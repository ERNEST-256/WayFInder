import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Request, Response, NextFunction } from "express";

vi.mock("../config/logger.js", () => ({
  logger: {
    info: vi.fn(),
  },
}));

import { logger } from "../config/logger.js";
import { requestLoggerMiddleware } from "./requestLogger.middleware.js";

describe("requestLoggerMiddleware", () => {
  function createMocks(path = "/api/v1/auth/login") {
    const req = {
      path,
      method: "POST",
    } as Request;

    const listeners: Record<string, () => void> = {};

    const res = {
      locals: {
        requestId: "test-request-id",
      },
      statusCode: 200,
      on: vi.fn((event: string, callback: () => void) => {
        listeners[event] = callback;
        return res;
      }),
    } as unknown as Response;

    const next = vi.fn() as NextFunction;

    return { req, res, next, listeners };
  }

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should register a finish listener", () => {
    const { req, res, next } = createMocks();

    requestLoggerMiddleware(req, res, next);

    expect(res.on).toHaveBeenCalledWith(
      "finish",
      expect.any(Function),
    );
  });

  it("should log completed requests with request details", () => {
    const { req, res, next, listeners } = createMocks();

    requestLoggerMiddleware(req, res, next);

    listeners.finish();

    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: "test-request-id",
        method: "POST",
        path: "/api/v1/auth/login",
        statusCode: 200,
        duration: expect.any(Number),
      }),
      "HTTP request completed",
    );
  });

  it.each(["/health", "/health/live"])(
    "should skip logging for %s",
    (path) => {
      const { req, res, next } = createMocks(path);

      requestLoggerMiddleware(req, res, next);

      expect(res.on).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledOnce();
    },
  );

  it("should not include query parameters in logs", () => {
    const { req, res, next, listeners } = createMocks();

    req.originalUrl = "/api/v1/auth/login?token=secret";

    requestLoggerMiddleware(req, res, next);
    listeners.finish();

    const loggedData = vi.mocked(logger.info).mock.calls[0]?.[0];

    expect(loggedData).not.toHaveProperty("originalUrl");
    expect(loggedData).not.toHaveProperty("query");
    expect(loggedData).toHaveProperty(
      "path",
      "/api/v1/auth/login",
    );
  });

  it("should call next()", () => {
    const { req, res, next } = createMocks();

    requestLoggerMiddleware(req, res, next);

    expect(next).toHaveBeenCalledOnce();
  });
});