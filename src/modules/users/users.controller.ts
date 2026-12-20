import { ObjectId } from "mongodb";

import { getMongoDatabase } from "../../config/database";
import {
    listUsersQuerySchema,
    updateMyProfileSchema,
    updateUserStatusSchema,
    updateUserRoleSchema,
    updateUserRequestPermissionSchema,
} from "./users.validation";
import type { RequestHandler } from "express";

const OBJECT_ID_HEX_REGEX = /^[0-9a-fA-F]{24}$/;

function parseObjectIdParam(
    value: string | string[] | undefined,
): { id: string; objectId: ObjectId } | null {
    if (typeof value !== "string" || !OBJECT_ID_HEX_REGEX.test(value)) {
        return null;
    }

    return {
        id: value,
        objectId: new ObjectId(value),
    };
}

export const getMyProfile: RequestHandler = (_req, res) => {
    const currentUser = res.locals.currentUser;

    if (!currentUser) {
        res.status(401).json({
            success: false,
            message: "Authentication required.",
        });
        return;
    }

    res.status(200).json({
        success: true,
        message: "Profile retrieved successfully.",
        user: currentUser,
    });
};


export const updateMyProfile: RequestHandler = async (req, res, next) => {
    try {
        const currentUser = res.locals.currentUser;

        if (!currentUser) {
            res.status(401).json({
                success: false,
                message: "Authentication required.",
            });
            return;
        }

        const validation = updateMyProfileSchema.safeParse(req.body);

        if (!validation.success) {
            res.status(400).json({
                success: false,
                message: "Invalid profile update data.",
                errors: validation.error.flatten(),
            });
            return;
        }

        const updatedUser = await getMongoDatabase()
            .collection("user")
            .findOneAndUpdate(
                {
                    _id: new ObjectId(currentUser.id),
                    status: "active",
                },
                {
                    $set: validation.data,
                },
                {
                    returnDocument: "after",
                    projection: {
                        email: 1,
                        name: 1,
                        role: 1,
                        status: 1,
                        bloodGroup: 1,
                        district: 1,
                        upazila: 1,
                    },
                },
            );

        if (!updatedUser) {
            res.status(404).json({
                success: false,
                message: "User profile not found.",
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            user: {
                id: updatedUser._id.toString(),
                email: updatedUser.email,
                name: updatedUser.name,
                role: updatedUser.role,
                status: updatedUser.status,
                bloodGroup: updatedUser.bloodGroup,
                district: updatedUser.district,
                upazila: updatedUser.upazila,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const listUsers: RequestHandler = async (req, res, next) => {
    try {
        const validation = listUsersQuerySchema.safeParse(req.query);

        if (!validation.success) {
            res.status(400).json({
                success: false,
                message: "Invalid user listing filters.",
                errors: validation.error.flatten(),
            });
            return;
        }

        const { role, status, page, limit } = validation.data;

        const filter: {
            role?: "donor" | "volunteer" | "admin";
            status?: "active" | "blocked";
        } = {};

        if (role) filter.role = role;
        if (status) filter.status = status;

        const collection = getMongoDatabase().collection("user");

        const [users, total] = await Promise.all([
            collection
                .find(filter, {
                    projection: {
                        email: 1,
                        name: 1,
                        role: 1,
                        status: 1,
                        bloodGroup: 1,
                        district: 1,
                        upazila: 1,
                        createdAt: 1,
                    },
                })
                .sort({ createdAt: -1, _id: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .toArray(),

            collection.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            message: "Users retrieved successfully.",
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
            users: users.map((user) => {
                const { _id, ...userData } = user;

                return {
                    id: _id.toString(),
                    ...userData,
                };
            }),
        });
    } catch (error) {
        next(error);
    }
};

export const updateUserStatus: RequestHandler = async (
    req,
    res,
    next,
) => {
    try {
        const currentUser = res.locals.currentUser;

        if (!currentUser) {
            res.status(401).json({
                success: false,
                message: "Authentication required.",
            });
            return;
        }

        const parsedUser = parseObjectIdParam(req.params.id);

        if (!parsedUser) {
            res.status(400).json({
                success: false,
                message: "Invalid user ID.",
            });
            return;
        }

        const { id: userId, objectId: targetUserId } = parsedUser;

        const validation = updateUserStatusSchema.safeParse(req.body);

        if (!validation.success) {
            res.status(400).json({
                success: false,
                message: "Invalid user status.",
                errors: validation.error.flatten(),
            });
            return;
        }

        const { status } = validation.data;

        if (
            userId === currentUser.id &&
            status === "blocked"
        ) {
            res.status(400).json({
                success: false,
                message: "You cannot block your own account.",
            });
            return;
        }

        const updatedUser = await getMongoDatabase()
            .collection("user")
            .findOneAndUpdate(
                {
                    _id: targetUserId,
                },
                {
                    $set: {
                        status,
                        updatedAt: new Date(),
                    },
                },
                {
                    returnDocument: "after",
                    projection: {
                        email: 1,
                        name: 1,
                        role: 1,
                        status: 1,
                        bloodGroup: 1,
                        district: 1,
                        upazila: 1,
                    },
                },
            );

        if (!updatedUser) {
            res.status(404).json({
                success: false,
                message: "User not found.",
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: `User ${status === "blocked" ? "blocked" : "activated"} successfully.`,
            user: {
                id: updatedUser._id.toString(),
                email: updatedUser.email,
                name: updatedUser.name,
                role: updatedUser.role,
                status: updatedUser.status,
                bloodGroup: updatedUser.bloodGroup,
                district: updatedUser.district,
                upazila: updatedUser.upazila,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const updateUserRole: RequestHandler = async (
    req,
    res,
    next,
) => {
    try {
        const currentUser = res.locals.currentUser;

        if (!currentUser) {
            res.status(401).json({
                success: false,
                message: "Authentication required.",
            });
            return;
        }

        const parsedUser = parseObjectIdParam(req.params.id);

        if (!parsedUser) {
            res.status(400).json({
                success: false,
                message: "Invalid user ID.",
            });
            return;
        }

        const { id: userId, objectId: targetUserId } = parsedUser;

        const validation = updateUserRoleSchema.safeParse(req.body);

        if (!validation.success) {
            res.status(400).json({
                success: false,
                message: "Invalid user role.",
                errors: validation.error.flatten(),
            });
            return;
        }

        if (userId === currentUser.id) {
            res.status(400).json({
                success: false,
                message: "You cannot change your own role.",
            });
            return;
        }

        const updatedUser = await getMongoDatabase()
            .collection("user")
            .findOneAndUpdate(
                {
                    _id: targetUserId,
                },
                {
                    $set: {
                        role: validation.data.role,
                        updatedAt: new Date(),
                    },
                },
                {
                    returnDocument: "after",
                    projection: {
                        email: 1,
                        name: 1,
                        role: 1,
                        status: 1,
                        bloodGroup: 1,
                        district: 1,
                        upazila: 1,
                    },
                },
            );

        if (!updatedUser) {
            res.status(404).json({
                success: false,
                message: "User not found.",
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: "User role updated successfully.",
            user: {
                id: updatedUser._id.toString(),
                email: updatedUser.email,
                name: updatedUser.name,
                role: updatedUser.role,
                status: updatedUser.status,
                bloodGroup: updatedUser.bloodGroup,
                district: updatedUser.district,
                upazila: updatedUser.upazila,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const updateUserRequestPermission: RequestHandler = async (
    req,
    res,
    next,
) => {
    try {
        const parsedUser = parseObjectIdParam(req.params.id);

        if (!parsedUser) {
            res.status(400).json({
                success: false,
                message: "Invalid user ID.",
            });
            return;
        }

        const validation = updateUserRequestPermissionSchema.safeParse(
            req.body,
        );

        if (!validation.success) {
            res.status(400).json({
                success: false,
                message: "Invalid donation request permission.",
                errors: validation.error.flatten(),
            });
            return;
        }

        const updatedUser = await getMongoDatabase()
            .collection("user")
            .findOneAndUpdate(
                {
                    _id: parsedUser.objectId,
                },
                {
                    $set: {
                        canCreateDonationRequests:
                            validation.data.canCreateDonationRequests,
                        updatedAt: new Date(),
                    },
                },
                {
                    returnDocument: "after",
                    projection: {
                        email: 1,
                        name: 1,
                        role: 1,
                        status: 1,
                        canCreateDonationRequests: 1,
                    },
                },
            );

        if (!updatedUser) {
            res.status(404).json({
                success: false,
                message: "User not found.",
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: validation.data.canCreateDonationRequests
                ? "Donation request creation permission enabled."
                : "Donation request creation permission disabled.",
            user: {
                id: updatedUser._id.toString(),
                email: updatedUser.email,
                name: updatedUser.name,
                role: updatedUser.role,
                status: updatedUser.status,
                canCreateDonationRequests:
                    updatedUser.canCreateDonationRequests,
            },
        });
    } catch (error) {
        next(error);
    }
};