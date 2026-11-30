import express from "express";
import request from "supertest";
import {
  describe,
  it,
  expect,
  vi,
  afterEach,
} from "vitest";

import app from "./app.js";

import { AppError } from "./errors/app.errors.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";

import { requestIdMiddleware } from "./middleware/requestId.middleware.js";
import { requestLoggerMiddleware } from "./middleware/requestLogger.middleware.js";
import { notFoundMiddleware } from "./middleware/notFound.middleware.js";
import { errorMiddleware } from "./middleware/errors.middlewares.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Application HTTP Integration Tests", () => {
  it("should return a successful health check with a request ID", async () => {
    const response = await request(app)
      .get("/health");

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      status: "ok",
      service: "auth",
    });

    expect(response.headers["x-request-id"]).toBeDefined();
  });

  it("should return a valid UUID in the request ID header", async () => {
    const response = await request(app)
      .get("/unknown-for-logging");

    expect(response.headers["x-request-id"]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it("should generate unique request IDs for separate requests", async () => {
    const firstResponse = await request(app).get("/health");
    const secondResponse = await request(app).get("/health");

    expect(firstResponse.headers["x-request-id"]).not.toBe(
      secondResponse.headers["x-request-id"],
    );
  });

  it("should return a standardized 404 response for unknown routes", async () => {
    const response = await request(app)
      .get("/unknown-endpoint");

    expect(response.status).toBe(404);

    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: "ROUTE_NOT_FOUND",
        message: "The requested endpoint was not found.",
      },
    });

    expect(response.body.requestId).toBe(
      response.headers["x-request-id"],
    );
  });

  it("should expose X-Request-ID to allowed frontend origins", async () => {
    const response = await request(app)
      .get("/health")
      .set("Origin", env.ORIGINS[0]);

    expect(response.headers["access-control-allow-origin"]).toBe(
      env.ORIGINS[0],
    );

    expect(response.headers["access-control-allow-credentials"]).toBe(
      "true",
    );

    expect(response.headers["access-control-expose-headers"]).toContain(
      "X-Request-ID",
    );
  });

  it("should handle CORS preflight requests", async () => {
    const response = await request(app)
      .options("/health")
      .set("Origin", env.ORIGINS[0])
      .set("Access-Control-Request-Method", "GET");

    expect(response.status).toBe(204);

    expect(response.headers["access-control-allow-origin"]).toBe(
      env.ORIGINS[0],
    );
  });

  it("should log completed requests with their request IDs", async () => {
    const loggerSpy = vi
      .spyOn(logger, "info")
      .mockImplementation(() => {});

    const response = await request(app)
      .get("/unknown-for-logging");

    expect(loggerSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: response.headers["x-request-id"],
        method: "GET",
        path: "/unknown-for-logging",
        statusCode: 404,
        duration: expect.any(Number),
      }),
      "HTTP request completed",
    );
  });
});

describe("Error Pipeline Integration Tests", () => {
  function createErrorTestApp(error: Error) {
    const testApp = express();

    testApp.use(requestIdMiddleware);
    testApp.use(requestLoggerMiddleware);

    testApp.get("/test-error", (_req, _res, next) => {
      next(error);
    });

    testApp.use(notFoundMiddleware);
    testApp.use(errorMiddleware);

    return testApp;
  }

  it("should handle operational application errors", async () => {
    const testApp = createErrorTestApp(
      new AppError(
        401,
        "Authentication required.",
        "UNAUTHORIZED",
      ),
    );

    const response = await request(testApp)
      .get("/test-error");

    expect(response.status).toBe(401);

    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required.",
      },
    });

    expect(response.body.requestId).toBe(
      response.headers["x-request-id"],
    );
  });

  it("should handle unexpected errors without exposing internal details", async () => {
    const loggerSpy = vi
      .spyOn(logger, "error")
      .mockImplementation(() => {});

    const sensitiveMessage =
      "Database connection failed with internal credentials.";

    const testApp = createErrorTestApp(
      new Error(sensitiveMessage),
    );

    const response = await request(testApp)
      .get("/test-error");

    expect(response.status).toBe(500);

    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });

    expect(JSON.stringify(response.body)).not.toContain(
      sensitiveMessage,
    );

    expect(response.body.requestId).toBe(
      response.headers["x-request-id"],
    );

    expect(loggerSpy).toHaveBeenCalled();
  });
});
