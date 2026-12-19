import { ObjectId } from "mongodb";

import { getMongoDatabase } from "../../config/database";
import {
    listUsersQuerySchema,
    updateMyProfileSchema,
} from "./users.validation";
import type { RequestHandler } from "express";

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

