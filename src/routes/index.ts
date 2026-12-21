import { Router } from "express";

import chatbotRouter from "../modules/chatbot/chatbot.route";
import dashboardRouter from "../modules/dashboard/dashboard.route";
import donationRequestsRouter from "../modules/donation-requests/donation-requests.route";
import { fundingsRouter, paymentsRouter } from "../modules/funding/funding.route";
import healthRouter from "../modules/health/health.route";
import locationsRouter from "../modules/locations/locations.route";
import usersRouter from "../modules/users/users.route";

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
