import type { RequestHandler } from "express";
import {AppError} from "../errors/app.errors.js";

export const notFoundMiddleware: RequestHandler = (req, res, next) => {
    next(new AppError(404, `The requested endpoint was not found.`, "ROUTE_NOT_FOUND"));
}