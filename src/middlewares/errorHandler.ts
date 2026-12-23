import type { ErrorRequestHandler } from "express";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    const statusCode =
        typeof err?.statusCode === "number" ? err.statusCode :
        typeof err?.status === "number" ? err.status : 500;

    const expected = err instanceof ApiError;

    const message =
        statusCode >= 500 && !expected && env.NODE_ENV === "production"
            ? "Internal server error"
            : (err instanceof Error ? err.message : "Something went wrong");

    if (statusCode >= 500 && env.NODE_ENV !== "test") {
        console.error(err);
    }

    res.status(statusCode).json({
        success: false,
        message,
        ...(expected && err.errors ? { errors: err.errors } : {}),
    });
};
