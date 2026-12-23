import type { Server } from "node:http";

export const ORIGIN = "http://localhost:3000";
const PORT = 5077;

// Tests wipe their database, so the name is fixed here and never read from .env.
Object.assign(process.env, {
    // Not "test": Better Auth switches its origin check off in that mode.
    NODE_ENV: "development",
    PORT: String(PORT),
    MONGODB_URI:
        process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/?replicaSet=rs0",
    MONGODB_DB_NAME: "bloodbondhu_test",
    CLIENT_ORIGIN: ORIGIN,
    BETTER_AUTH_URL: `http://127.0.0.1:${PORT}`,
    BETTER_AUTH_SECRET: "test-secret-that-is-at-least-32-characters",
    STRIPE_SECRET_KEY: "sk_test_fake",
    STRIPE_WEBHOOK_SECRET: "whsec_test_secret",
    GEMINI_API_KEY: "fake-gemini-key",
    FUNDING_CURRENCY: "bdt",
    COOKIE_CROSS_SITE: "false",
    TRUST_PROXY: "0",
});

export const BASE = `http://127.0.0.1:${PORT}`;

export async function startTestServer() {
    const { connectDatabase, getMongoDatabase } = await import("../src/config/database.js");
    const { ensureIndexes } = await import("../src/config/indexes.js");
    const { createAuth } = await import("../src/config/auth.js");
    const { createApp } = await import("../src/app.js");
    const mongoose = (await import("mongoose")).default;

    await connectDatabase();
    await getMongoDatabase().dropDatabase();
    await ensureIndexes();

    const auth = createAuth();
    const server: Server = createApp(auth).listen(PORT, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));

    return {
        auth,
        db: getMongoDatabase(),
        async close() {
            server.closeAllConnections();
            server.close();
            await mongoose.disconnect();
        },
    };
}

interface Options {
    token?: string;
    cookie?: string;
    body?: unknown;
    headers?: Record<string, string>;
}

export async function call(method: string, path: string, options: Options = {}) {
    const response = await fetch(BASE + path, {
        method,
        headers: {
            origin: ORIGIN,
            ...(options.body !== undefined && { "content-type": "application/json" }),
            ...(options.token && { authorization: `Bearer ${options.token}` }),
            ...(options.cookie && { cookie: options.cookie }),
            ...options.headers,
        },
        body:
            options.body === undefined
                ? undefined
                : typeof options.body === "string"
                  ? options.body
                  : JSON.stringify(options.body),
    });
    const body: any = await response.json().catch(() => null);

    return { status: response.status, body, headers: response.headers };
}

export const registration = (name: string, extra: Record<string, unknown> = {}) => ({
    name,
    email: `${name}@example.com`,
    password: "password123",
    image: "https://example.com/avatar.png",
    bloodGroup: "A+",
    district: "Dhaka",
    upazila: "Savar",
    ...extra,
});

export async function register(name: string, extra: Record<string, unknown> = {}) {
    const signUp = await call("POST", "/api/auth/sign-up/email", {
        body: registration(name, extra),
    });

    if (signUp.status !== 200) {
        throw new Error(`Sign-up failed: ${JSON.stringify(signUp.body)}`);
    }

    const cookie = signUp.headers
        .getSetCookie()
        .map((value) => value.split(";")[0])
        .join("; ");
    const jwt = await call("GET", "/api/auth/token", { cookie });

    return {
        id: signUp.body.user.id as string,
        token: jwt.body.token as string,
        cookie,
    };
}
