
import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";
import { createAuth } from "./config/auth.js";
import { createApp } from "./app.js";
import { ensureIndexes } from "./config/indexes.js";
import mongoose from "mongoose";

async function startServer(): Promise<void> {
  // Connect to MongoDB first.
  await connectDatabase();

  await ensureIndexes();

  // Initialize Better Auth after the database connection.
  const auth = createAuth();

  // Create the Express application.
  const app = createApp(auth);

  const server = app.listen(env.PORT, () => {
    console.log(`BloodBondhu API listening on port ${env.PORT}`);
    console.log(`Environment: ${env.NODE_ENV}`);
  });

  const shutdown = (signal: string): void => {
    console.log(`${signal} received. Shutting down gracefully...`);

    server.close(() => {
      void mongoose.connection.close().finally(() => {
        console.log("HTTP server and MongoDB connection closed.");
        process.exit(0);
      });
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((error: unknown) => {
  console.error("Failed to start BloodBondhu API:", error);
  process.exit(1);
});
