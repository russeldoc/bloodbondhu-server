
import { Router } from "express";

import { authenticate } from "../../middlewares/auth";
import {
    loadActiveUser,
    requireRoles,
} from "../../middlewares/authorization";

import {
    acceptDonationRequest,
    cancelDonationRequest,
    completeDonationRequest,
    createDonationRequest,
    getDonationRequestById,
    listDonationRequests,
    updateDonationRequest,
} from "./donation-requests.controller";

const router = Router();

// Create a donation request
router.post(
    "/",
    authenticate,
    loadActiveUser,
    createDonationRequest,
);

// List donation requests
router.get(
    "/",
    authenticate,
    loadActiveUser,
    listDonationRequests,
);

// Accept a pending donation request (donors only)
router.patch(
    "/:id/accept",
    authenticate,
    loadActiveUser,
    requireRoles("donor"),
    acceptDonationRequest,
);

// Complete an accepted donation request (donors only)
router.patch(
    "/:id/complete",
    authenticate,
    loadActiveUser,
    requireRoles("donor"),
    completeDonationRequest,
);

// Cancel a donation request (requester or admin; checked in controller)
router.patch(
    "/:id/cancel",
    authenticate,
    loadActiveUser,
    cancelDonationRequest,
);

// Get a single donation request
router.get(
    "/:id",
    authenticate,
    loadActiveUser,
    getDonationRequestById,
);

// Update a donation request
router.patch(
    "/:id",
    authenticate,
    loadActiveUser,
    updateDonationRequest,
);

export default router;
