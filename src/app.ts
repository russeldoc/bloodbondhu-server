
import express, { type RequestHandler } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { toNodeHandler } from "better-auth/node";

import { env } from "./config/env.js";
import { createAuth } from "./config/auth.js";
import { connectDatabase } from "./config/database.js";
import { ensureIndexes } from "./config/indexes.js";
import apiRouter from "./routes/index.js";
import { handleStripeWebhook } from "./modules/funding/funding.controller.js";
import { notFoundHandler } from "./middlewares/notFound.js";
import { errorHandler } from "./middlewares/errorHandler.js";

const securityHeaders = helmet as unknown as () => RequestHandler;
export function createApp(auth: ReturnType<typeof createAuth>) {
  const app = express();

  app.set("trust proxy", env.TRUST_PROXY);
  app.use(securityHeaders());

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

/**
 * Entry point for serverless hosting such as Vercel. The database connects on
 * the first request each instance receives. `npm run dev` and `npm start` use
 * server.ts instead.
 */
let ready: Promise<express.Express> | undefined;

async function initialize() {
  await connectDatabase();
  await ensureIndexes();
  return createApp(createAuth());
}

const serverless = express();

serverless.use((req, res, next) => {
  ready ??= initialize();

  ready
    .then((app) => app(req, res, next))
    .catch((error: unknown) => {
      ready = undefined; // try again on the next request
      console.error("Failed to initialize BloodBondhu API:", error);
      if (!res.headersSent) {
        res.status(503).json({
          success: false,
          message: "The service is starting up. Please try again.",
        });
      }
    });
});

export default serverless;
