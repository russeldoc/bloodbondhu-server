import { ObjectId } from "mongodb";

import { getMongoDatabase } from "../../config/database";
import { updateMyProfileSchema } from "./users.validation";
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

