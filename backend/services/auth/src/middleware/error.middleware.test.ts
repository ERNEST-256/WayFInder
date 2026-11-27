import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Request, Response, NextFunction } from "express";

import { errorMiddleware } from "./errors.middlewares.js";
import { AppError } from "../errors/app.errors.js";
import { logger } from "../config/logger.js";

vi.mock("../config/logger.js", () => ({
    logger: {
        error: vi.fn(),
    },
}));

function createMockResponse() {
    const res = {
        headersSent: false,
        locals: {
            requestId: "req_test_123",
        },
        status: vi.fn(),
        json: vi.fn(),
    };

    res.status.mockReturnValue(res);
    res.json.mockReturnValue(res);

    return res;
}

describe("errorMiddleware", () => {
    let req: Request;
    let res: ReturnType<typeof createMockResponse>;
    let next: NextFunction;

    beforeEach(() => {
        vi.clearAllMocks();

        req = {} as Request;
        res = createMockResponse();
        next = vi.fn();
    });

    it("should handle application errors correctly", () => {
        const error = new AppError(
            "An account with this email already exists.",
            409,
            "EMAIL_ALREADY_EXISTS",
        );

        errorMiddleware(
            error,
            req,
            res as unknown as Response,
            next,
        );

        expect(res.status).toHaveBeenCalledWith(409);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            error: {
                code: "EMAIL_ALREADY_EXISTS",
                message: "An account with this email already exists.",
            },
            requestId: "req_test_123",
        });

        expect(logger.error).not.toHaveBeenCalled();
    });

    it("should handle unexpected errors with status 500", () => {
        const error = new Error("Database connection failed");

        errorMiddleware(
            error,
            req,
            res as unknown as Response,
            next,
        );

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "An unexpected error occurred.",
            },
            requestId: "req_test_123",
        });
    });

    it("should log unexpected errors with stack traces", () => {
        const error = new Error("Database connection failed");

        errorMiddleware(
            error,
            req,
            res as unknown as Response,
            next,
        );

        expect(logger.error).toHaveBeenCalledWith(
            expect.objectContaining({
                requestId: "req_test_123",
                statusCode: 500,
                error: expect.objectContaining({
                    name: "Error",
                    message: "Database connection failed",
                    stack: expect.any(String),
                }),
            }),
            "Request failed",
        );
    });

    it("should not expose internal error messages to clients", () => {
        const error = new Error(
            "Sensitive database credentials or connection details",
        );

        errorMiddleware(
            error,
            req,
            res as unknown as Response,
            next,
        );

        const response = res.json.mock.calls[0][0];

        expect(response.error.message).toBe(
            "An unexpected error occurred.",
        );

        expect(response.error.message).not.toContain(
            "Sensitive database credentials",
        );
    });

    it("should delegate errors when response headers are already sent", () => {
        res.headersSent = true;

        const error = new Error("Response already started");

        errorMiddleware(
            error,
            req,
            res as unknown as Response,
            next,
        );

        expect(next).toHaveBeenCalledWith(error);
        expect(res.status).not.toHaveBeenCalled();
        expect(res.json).not.toHaveBeenCalled();
    });

    it("should safely handle non-Error values", () => {
        errorMiddleware(
            "Unexpected string error",
            req,
            res as unknown as Response,
            next,
        );

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "An unexpected error occurred.",
            },
            requestId: "req_test_123",
        });
    });
});
