import mongoose from "mongoose";
import type { ClientSession } from "mongodb";
import { env } from "./env.js";

export async function connectDatabase(): Promise<void> {
  mongoose.set("strictQuery", true);
  await mongoose.connect(env.MONGODB_URI, {
    dbName: env.MONGODB_DB_NAME,
    serverSelectionTimeoutMS: 10_000,
  });
  console.log("MongoDB connected successfully.");
}

export function getDatabaseStatus():
  | "disconnected"
  | "connected"
  | "connecting"
  | "disconnecting" {
  const states: Record<
    number,
    "disconnected" | "connected" | "connecting" | "disconnecting"
  > = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  return states[mongoose.connection.readyState] ?? "disconnected";
}

export function getMongoDatabase() {
  const db = mongoose.connection.db;

  if (!db) {
    throw new Error("MongoDB connection is not established.");
  }

  return db;
}

export function getMongoClient() {
  if (mongoose.connection.readyState !== 1) {
    throw new Error("MongoDB connection is not established.");
  }

  return mongoose.connection.getClient();
}

/** Runs `work` in a transaction. MongoDB retries it on write conflicts. */
export async function runInTransaction<T>(
  work: (session: ClientSession) => Promise<T>,
): Promise<T> {
  const session = getMongoClient().startSession();

  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
}
