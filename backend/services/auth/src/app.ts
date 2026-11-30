import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { env } from "./config/env.js";
import { requestIdMiddleware } from "./middleware/requestId.middleware.js";
import { requestLoggerMiddleware } from "./middleware/requestLogger.middleware.js";
import { notFoundMiddleware } from "./middleware/notFound.middleware.js";
import { errorMiddleware } from "./middleware/errors.middlewares.js";


const app = express();

app.use(requestIdMiddleware);

app.use(requestLoggerMiddleware);

app.use(
    cors({
    origin: env.ORIGINS,
    credentials: true,
    methods : ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["X-Request-ID"],

}))

app.use(express.json({"limit": "30kb"}));
app.use(cookieParser())
app.use(express.urlencoded({ extended: true }));


app.get("/health" , (_req, res) => {
     res.status(200).json({ status: "ok", service : "auth" });
})

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;