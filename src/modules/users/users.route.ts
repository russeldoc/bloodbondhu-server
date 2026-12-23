import { Router } from "express";

import { authenticate } from "../../middlewares/auth";
import { loadActiveUser, loadUser, requireRoles } from "../../middlewares/authorization";
import { limitPerMinute } from "../../middlewares/rateLimit";
import { listDonationsOfUser, listMyDonations } from "../donation-records/donation-records.controller";
import {
    getMyProfile,
    listUsers,
    searchDonors,
    updateMyProfile,
    updateUserRequestPermission,
    updateUserRole,
    updateUserStatus,
} from "./users.controller";

const router = Router();
const admin = [authenticate, ...loadActiveUser, requireRoles("admin")];

router.get("/search", limitPerMinute(60), searchDonors);

// Blocked users may still read their profile, so the UI can show their status.
router.get("/me", authenticate, loadUser, getMyProfile);
router.patch("/me", authenticate, ...loadActiveUser, updateMyProfile);

router.get("/me/donations", authenticate, ...loadActiveUser, listMyDonations);

router.get("/", ...admin, listUsers);
router.get("/:id/donations", ...admin, listDonationsOfUser);
router.patch("/:id/status", ...admin, updateUserStatus);
router.patch("/:id/role", ...admin, updateUserRole);
router.patch("/:id/request-permission", ...admin, updateUserRequestPermission);

export default router;
