import { Router } from "express";

import { authenticate } from "../../middlewares/auth.js";
import { loadActiveUser, requireRoles } from "../../middlewares/authorization.js";
import {
    acceptDonationRequest,
    createDonationRequest,
    getDonationRequestById,
    listAllRequests,
    listMyRequests,
    listPublicRequests,
    removeDonationRequest,
    setStatus,
    updateDonationRequest,
    updateDonationStatus,
} from "./donation-requests.controller.js";

const router = Router();
const active = [authenticate, ...loadActiveUser];

router.get("/public", listPublicRequests);
router.get("/my", ...active, listMyRequests);
router.get("/", ...active, requireRoles("admin", "volunteer"), listAllRequests);
router.post("/", ...active, createDonationRequest);

router.get("/:id", ...active, getDonationRequestById);
router.patch("/:id", ...active, updateDonationRequest);
router.delete("/:id", ...active, removeDonationRequest);
router.patch("/:id/accept", ...active, acceptDonationRequest);
router.patch("/:id/status", ...active, updateDonationStatus);
router.patch("/:id/complete", ...active, setStatus("done"));
router.patch("/:id/cancel", ...active, setStatus("canceled"));

export default router;
