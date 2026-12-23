
import type { Request, Response, NextFunction } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";

import { env } from "../config/env.js";

const JWKS = createRemoteJWKSet(
    new URL("/api/auth/jwks", env.BETTER_AUTH_URL),
);

export async function authenticate(
    req: Request,
    res: Response,
    next: NextFunction,
): Promise<void> {
    try {
        const authorization = req.headers.authorization;

        if (!authorization?.startsWith("Bearer ")) {
            res.status(401).json({
                success: false,
                message: "Authentication required.",
            });
            return;
        }

        const token = authorization.slice(7).trim();

        if (!token) {
            res.status(401).json({
                success: false,
                message: "Authentication token is missing.",
            });
            return;
        }

        const { payload } = await jwtVerify(token, JWKS, {
            issuer: env.BETTER_AUTH_URL,
            audience: env.BETTER_AUTH_URL,
            algorithms: ["EdDSA"],
        });

        if (!payload.sub) {
            res.status(401).json({
                success: false,
                message: "Invalid authentication token.",
            });
            return;
        }

        res.locals.authUser = {
            id: payload.sub,
            email:
                typeof payload.email === "string"
                    ? payload.email
                    : undefined,
        };

        next();
    } catch {
        res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token.",
        });
    }
}
