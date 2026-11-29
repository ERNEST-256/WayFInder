import {logger} from "../config/logger.js";
import {performance} from "node:perf_hooks";
import type { RequestHandler } from "express";  

const IGNORED_PATHS = new Set(["/health", "/health/live"]);

export const requestLoggerMiddleware: RequestHandler = (req, res, next) => {
    if( IGNORED_PATHS.has(req.path)) {
        return next();
    }

    const startTime = performance.now();

    res.on("finish", () =>{
        const duration = Number((performance.now() - startTime).toFixed(2));
        logger.info({
            requestId: res.locals.requestId ?? null ,
            method : req.method,
            path : req.path,
            statusCode : res.statusCode,
            duration : duration,
        },"HTTP request completed");
    })


    next();

}
