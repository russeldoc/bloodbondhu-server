import { Router } from "express";

import { authenticate } from "../../middlewares/auth";
import { loadActiveUser } from "../../middlewares/authorization";
import { getMyProfile } from "./users.controller";

const router = Router();

router.get(
    "/me",
    authenticate,
    loadActiveUser,
    getMyProfile,
);

export default router;
