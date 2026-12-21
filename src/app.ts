
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { toNodeHandler } from "better-auth/node";

import { env } from "./config/env";
import { createAuth } from "./config/auth";
import apiRouter from "./routes";
import { handleStripeWebhook } from "./modules/funding/funding.controller";
import { notFoundHandler } from "./middlewares/notFound";
import { errorHandler } from "./middlewares/errorHandler";

export function createApp(auth: ReturnType<typeof createAuth>) {
  const app = express();

  app.set("trust proxy", env.TRUST_PROXY);
  app.use(helmet());

  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      credentials: true,
    }),
  );

  app.use(
    morgan(env.NODE_ENV === "production" ? "combined" : "dev", {
      skip: () => process.env.npm_lifecycle_event === "test",
    }),
  );

  // Better Auth must handle requests before body parsers.
  app.all("/api/auth/{*any}", toNodeHandler(auth));

  // Stripe signs the raw bytes, so this must come before the JSON parser.
  app.post(
    "/api/payments/webhook",
    express.raw({ type: "application/json" }),
    handleStripeWebhook,
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));

  app.get("/", (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome to BloodBondhu API",
    });
  });

  app.use("/api", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
