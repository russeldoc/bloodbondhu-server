import { rateLimit } from "express-rate-limit";

export function limitPerMinute(limit: number) {
    return rateLimit({
        windowMs: 60_000,
        limit,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        message: {
            success: false,
            message: "Too many requests. Please try again shortly.",
        },
    });
}
