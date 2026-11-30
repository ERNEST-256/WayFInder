import { describe, it, expect, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";

import { AppError } from "../errors/app.errors.js";
import { notFoundMiddleware } from "./notFound.middleware.js";

describe("notFoundMiddleware", () => {
  it("should pass a 404 AppError to next()", () => {
    const req = {} as Request;
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;

    const next = vi.fn();

    notFoundMiddleware(req, res, next as unknown as NextFunction);

    expect(next).toHaveBeenCalledOnce();

    const error = next.mock.calls[0][0];

    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(404);
  });

  it("should use the ROUTE_NOT_FOUND error code", () => {
    const req = {} as Request;
    const res = {} as Response;
    const next = vi.fn();

    notFoundMiddleware(req, res, next as unknown as NextFunction);

    const error = next.mock.calls[0][0];

    expect(error.code).toBe("ROUTE_NOT_FOUND");
  });

  it("should provide the expected error message", () => {
    const req = {} as Request;
    const res = {} as Response;
    const next = vi.fn();

    notFoundMiddleware(req, res, next as unknown as NextFunction);

    const error = next.mock.calls[0][0];

    expect(error.message).toBe(
      "The requested endpoint was not found.",
    );
  });

  it("should not send a response directly", () => {
    const req = {} as Request;

    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;

    const next = vi.fn() as NextFunction;

    notFoundMiddleware(req, res, next);

    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });
});
