import { describe, it, expect, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";

import { requestIdMiddleware } from "./requestId.middleware.js";

describe("requestIdMiddleware", () => {
  function createMocks() {
    const req = {} as Request;

    const res = {
      locals: {},
      setHeader: vi.fn(),
    } as unknown as Response;

    const next = vi.fn() as NextFunction;

    return { req, res, next };
  }

  it("should generate a valid UUID", () => {
    const { req, res, next } = createMocks();

    requestIdMiddleware(req, res, next);

    expect(res.locals.requestId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it("should store the request ID in res.locals", () => {
    const { req, res, next } = createMocks();

    requestIdMiddleware(req, res, next);

    expect(res.locals.requestId).toBeDefined();
    expect(typeof res.locals.requestId).toBe("string");
  });

  it("should set the X-Request-ID response header", () => {
    const { req, res, next } = createMocks();

    requestIdMiddleware(req, res, next);

    expect(res.setHeader).toHaveBeenCalledWith(
      "X-Request-ID",
      res.locals.requestId,
    );
  });

  it("should generate unique IDs for separate requests", () => {
    const first = createMocks();
    const second = createMocks();

    requestIdMiddleware(first.req, first.res, first.next);
    requestIdMiddleware(second.req, second.res, second.next);

    expect(first.res.locals.requestId).not.toBe(
      second.res.locals.requestId,
    );
  });

  it("should call next()", () => {
    const { req, res, next } = createMocks();

    requestIdMiddleware(req, res, next);

    expect(next).toHaveBeenCalledOnce();
  });
});