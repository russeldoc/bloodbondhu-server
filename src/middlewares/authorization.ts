import type { RequestHandler } from "express";
import { ObjectId } from "mongodb";

import { getMongoDatabase } from "../config/database.js";
import { USER_ROLES, type UserRole, type UserStatus } from "../utils/constants.js";
import { ApiError } from "../utils/ApiError.js";

export type { UserRole };

export interface CurrentUser {
    id: string;
    email: string;
    name: string;
    avatar: string | null;
    role: UserRole;
    status: UserStatus;
    bloodGroup?: string;
    district?: string;
    upazila?: string;
    donorSearchVisible: boolean;
    canCreateDonationRequests: boolean;
}

export function toCurrentUser(user: Record<string, any>): CurrentUser {
    return {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        avatar: user.image ?? null,
        role: user.role,
        status: user.status === "active" ? "active" : "blocked",
        bloodGroup: user.bloodGroup,
        district: user.district,
        upazila: user.upazila,
        donorSearchVisible: user.donorSearchVisible === true,
        canCreateDonationRequests: user.canCreateDonationRequests !== false,
    };
}

/** Loads role and status from the database, never from the token. */
export const loadUser: RequestHandler = async (_req, res, next) => {
    const userId: unknown = res.locals.authUser?.id;

    if (typeof userId !== "string" || !/^[a-fA-F0-9]{24}$/.test(userId)) {
        throw new ApiError(401, "Invalid user identity.");
    }

    const user = await getMongoDatabase()
        .collection("user")
        .findOne({ _id: new ObjectId(userId) });

    if (!user) {
        throw new ApiError(401, "User account not found.");
    }

    if (!(USER_ROLES as readonly unknown[]).includes(user.role)) {
        throw new ApiError(403, "Your account has an invalid role.");
    }

    res.locals.currentUser = toCurrentUser(user);
    next();
};

const requireActive: RequestHandler = (_req, res, next) => {
    if (res.locals.currentUser.status !== "active") {
        throw new ApiError(403, "Your account is blocked or inactive.");
    }

    next();
};

export const loadActiveUser = [loadUser, requireActive];

export function requireRoles(...allowedRoles: UserRole[]): RequestHandler {
    return (_req, res, next) => {
        const currentUser = res.locals.currentUser as CurrentUser | undefined;

        if (!currentUser) {
            throw new ApiError(401, "Authentication required.");
        }

        if (!allowedRoles.includes(currentUser.role)) {
            throw new ApiError(403, "You do not have permission to access this resource.");
        }

        next();
    };
}
