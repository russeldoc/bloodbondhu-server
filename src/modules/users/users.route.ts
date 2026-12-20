import { Router } from "express";
import { authenticate } from "../../middlewares/auth";
import {
    loadActiveUser,
    requireRoles,
} from "../../middlewares/authorization";
import {
    getMyProfile,
    listUsers,
    updateMyProfile,
    updateUserStatus,
    updateUserRole,
    updateUserRequestPermission,
} from "./users.controller";

const router = Router();

router.get(
    "/",
    authenticate,
    loadActiveUser,
    requireRoles("admin"),
    listUsers,
);

router.get(
    "/me",
    authenticate,
    loadActiveUser,
    getMyProfile,
);

router.patch(
    "/me",
    authenticate,
    loadActiveUser,
    updateMyProfile,
);

router.patch(
    "/:id/status",
    authenticate,
    loadActiveUser,
    requireRoles("admin"),
    updateUserStatus,
);

router.patch(
    "/:id/role",
    authenticate,
    loadActiveUser,
    requireRoles("admin"),
    updateUserRole,
);

router.patch(
    "/:id/request-permission",
    authenticate,
    loadActiveUser,
    requireRoles("admin"),
    updateUserRequestPermission,
);

export default router;
