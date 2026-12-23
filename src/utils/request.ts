import type { Response } from "express";
import { ObjectId } from "mongodb";
import { z } from "zod";

import type { CurrentUser } from "../middlewares/authorization.js";
import { ApiError } from "./ApiError.js";

export function parse<T extends z.ZodType>(
    schema: T,
    input: unknown,
    message = "Invalid request data.",
): z.output<T> {
    const result = schema.safeParse(input ?? {});

    if (!result.success) {
        throw new ApiError(400, message, z.flattenError(result.error));
    }

    return result.data;
}

export function parseId(value: unknown, label = "ID"): ObjectId {
    if (typeof value !== "string" || !/^[a-fA-F0-9]{24}$/.test(value)) {
        throw new ApiError(400, `Invalid ${label}.`);
    }

    return new ObjectId(value);
}

/** Only call in handlers that run after loadUser or loadActiveUser. */
export function getCurrentUser(res: Response): CurrentUser {
    const user = res.locals.currentUser as CurrentUser | undefined;

    if (!user) {
        throw new ApiError(401, "Authentication required.");
    }

    return user;
}

export const paginationShape = {
    page: z.coerce.number().int().min(1).max(100_000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
};

export function paginate(page: number, limit: number, total: number) {
    return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

export function withId<T extends { _id: ObjectId }>(document: T) {
    const { _id, ...rest } = document;
    return { id: _id.toString(), ...rest };
}
