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

export default router;
