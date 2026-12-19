import type { ErrorRequestHandler } from "express";
import { env } from "../config/env";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const statusCode =
    typeof err?.statusCode === "number" ? err.statusCode :
    typeof err?.status === "number" ? err.status : 500;

  const message =
    statusCode >= 500 && env.NODE_ENV === "production"
      ? "Internal server error"
      : (err instanceof Error ? err.message : "Something went wrong");

  if (env.NODE_ENV !== "test") {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};
