import { Router } from "express";

import chatbotRouter from "../modules/chatbot/chatbot.route.js";
import dashboardRouter from "../modules/dashboard/dashboard.route.js";
import donationRequestsRouter from "../modules/donation-requests/donation-requests.route.js";
import { fundingsRouter, paymentsRouter } from "../modules/funding/funding.route.js";
import healthRouter from "../modules/health/health.route.js";
import locationsRouter from "../modules/locations/locations.route.js";
import usersRouter from "../modules/users/users.route.js";

const router = Router();

router.use("/health", healthRouter);
router.use("/locations", locationsRouter);
router.use("/users", usersRouter);
router.use("/donation-requests", donationRequestsRouter);
router.use("/dashboard", dashboardRouter);
router.use("/payments", paymentsRouter);
router.use("/fundings", fundingsRouter);
router.use("/chatbot", chatbotRouter);

export default router;
