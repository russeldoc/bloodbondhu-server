
import type { RequestHandler } from "express";
import { ObjectId } from "mongodb";

import { getMongoDatabase } from "../config/database";

export type UserRole = "donor" | "volunteer" | "admin";

interface UserDocument {
    _id: ObjectId;
    email: string;
    name: string;
    role?: string;
    status?: string;
    canCreateDonationRequests?: boolean;
    bloodGroup?: string;
    district?: string;
    upazila?: string;
}

interface CurrentUser {
    id: string;
    email: string;
    name: string;
    role: UserRole;
    status: "active";
    canCreateDonationRequests: boolean;
    bloodGroup?: string;
    district?: string;
    upazila?: string;
}

export const loadActiveUser: RequestHandler = async (
    _req,
    res,
    next,
) => {
    try {
        const authUser = res.locals.authUser as
            | { id?: string }
            | undefined;

        const userId = authUser?.id;

        if (!userId || !/^[a-fA-F0-9]{24}$/.test(userId)) {
            res.status(401).json({
                success: false,
                message: "Invalid user identity.",
            });
            return;
        }

        const user = await getMongoDatabase()
            .collection<UserDocument>("user")
            .findOne({
                _id: new ObjectId(userId),
            });

        if (!user) {
            res.status(401).json({
                success: false,
                message: "User account not found.",
            });
            return;
        }

        if (user.status !== "active") {
            res.status(403).json({
                success: false,
                message: "Your account is blocked or inactive.",
            });
            return;
        }

        if (
            user.role !== "donor" &&
            user.role !== "volunteer" &&
            user.role !== "admin"
        ) {
            res.status(403).json({
                success: false,
                message: "Your account has an invalid role.",
            });
            return;
        }

        const currentUser: CurrentUser = {
            id: user._id.toString(),
            email: user.email,
            name: user.name,
            role: user.role,
            status: "active",
            bloodGroup: user.bloodGroup,
            district: user.district,
            upazila: user.upazila,
            canCreateDonationRequests:
                user.canCreateDonationRequests !== false,
        };

        res.locals.currentUser = currentUser;

        next();
    } catch (error) {
        next(error);
    }
};

export function requireRoles(
    ...allowedRoles: UserRole[]
): RequestHandler {
    return (_req, res, next) => {
        const currentUser = res.locals.currentUser as
            | CurrentUser
            | undefined;

        if (!currentUser) {
            res.status(401).json({
                success: false,
                message: "Authentication required.",
            });
            return;
        }

        if (!allowedRoles.includes(currentUser.role)) {
            res.status(403).json({
                success: false,
                message: "You do not have permission to access this resource.",
            });
            return;
        }

        next();
    };
}
