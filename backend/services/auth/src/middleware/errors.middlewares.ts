import { prismaErrorMapper } from "../errors/prisma.errors.js";
import type { ErrorRequestHandler } from "express";
import { AppError } from "../errors/app.errors.js";
import { logger } from "../config/logger.js";

export const errorMiddleware: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }
    const originalError : unknown = err;
    const mappedError = prismaErrorMapper(originalError);
    const effectiveError = mappedError ?? originalError;
    const isOperationalError = effectiveError instanceof AppError && effectiveError.isOperational;
    const statusCode = isOperationalError ? effectiveError.statusCode : 500;
    const errorCode = isOperationalError ? effectiveError.code : "INTERNAL_SERVER_ERROR";
    const errorMessage = isOperationalError ? effectiveError.message : "An unexpected error occurred.";
    const requestId = typeof res.locals.requestId === "string" ? res.locals.requestId : null;

    if (statusCode >= 500) {
        logger.error({
            requestId,
            statusCode,
            error: {
            name: originalError instanceof Error? originalError.name: "UnknownError",
            message: originalError instanceof Error? originalError.message: "A non-Error value was thrown",
            stack: originalError instanceof Error? originalError.stack: undefined,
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


export default errorMiddleware;
