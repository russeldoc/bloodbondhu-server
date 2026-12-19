import { Router } from "express";

import { authenticate } from "../../middlewares/auth";
import { loadActiveUser } from "../../middlewares/authorization";
import {
    getMyProfile,
    updateMyProfile,
} from "./users.controller";

const router = Router();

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
