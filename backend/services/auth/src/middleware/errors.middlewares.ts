import type { ErrorRequestHandler } from "express";
import { AppError } from "../errors/app.errors.js";
import { logger } from "../config/logger.js";

export const errorMiddleware: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }
    const isAppError = err instanceof AppError;
    const statusCode = isAppError ? err.statusCode : 500;
    const errorCode = isAppError ? err.code : "INTERNAL_SERVER_ERROR";
    const errorMessage = isAppError ? err.message : "An unexpected error occurred.";
    const requestId = typeof res.locals.requestId === "string" ? res.locals.requestId : null;

    if (!isAppError || statusCode >= 500) {
        const unexpectedError = err instanceof Error ? err : new Error(String(err));
        logger.error({
            requestId,
            statusCode,
            error: {
                name: unexpectedError.name,
                message: unexpectedError.message,
                stack: unexpectedError.stack,
            },
        }, "Request failed");
    }

    return res.status(statusCode).json({
        success: false,
        error: {
            code: errorCode,
            message: errorMessage,
        },
        requestId,
    });
};

export const errorHandler = errorMiddleware;
