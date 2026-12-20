
import { Router } from "express";

import healthRouter from "../modules/health/health.route";
import usersRouter from "../modules/users/users.route";

import { authenticate } from "../middlewares/auth";
import {
    loadActiveUser,
    requireRoles,
} from "../middlewares/authorization";
import donationRequestsRouter from "../modules/donation-requests/donation-requests.route";


const router = Router();
router.use("/health", healthRouter);
router.use("/users", usersRouter);
router.use("/donation-requests", donationRequestsRouter);

router.get(
    "/auth-check",
    authenticate,
    loadActiveUser,
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Authentication and authorization successful.",
            user: res.locals.currentUser,
        });
    },
);

router.get(
    "/admin-check",
    authenticate,
    loadActiveUser,
    requireRoles("admin"),
    (_req, res) => {
        res.status(200).json({
            success: true,
            message: "Admin access granted.",
        });
    },
);

export default router;
