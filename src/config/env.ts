import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

// A blank line such as `GEMINI_API_KEY=` in .env means "not configured".
const optionalString = z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string().optional(),
);

const origin = z.url().transform((value) => new URL(value).origin);

const envSchema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(5000),
    MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
    MONGODB_DB_NAME: z.string().min(1).default("bloodbondhu"),
    CLIENT_ORIGIN: origin.default("http://localhost:3000"),

    BETTER_AUTH_SECRET: z
        .string()
        .min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
    BETTER_AUTH_URL: origin,

    // Set true only if the browser calls this API from a different site.
    COOKIE_CROSS_SITE: z.enum(["true", "false"]).default("false"),
    // Number of reverse proxies in front of the server (usually 1 when hosted).
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),

    STRIPE_SECRET_KEY: optionalString,
    STRIPE_WEBHOOK_SECRET: optionalString,
    FUNDING_CURRENCY: z.string().length(3).toLowerCase().default("bdt"),

    GEMINI_API_KEY: optionalString,
    GEMINI_MODEL: z.string().min(1).default("gemini-3.5-flash-lite"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    console.error("Invalid environment configuration:");
    console.error(z.prettifyError(parsed.error));
    process.exit(1);
}

export const env = parsed.data;
