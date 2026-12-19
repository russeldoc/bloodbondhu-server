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
