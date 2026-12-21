import { Router } from "express";

import { authenticate } from "../../middlewares/auth";
import { loadActiveUser } from "../../middlewares/authorization";
import { limitPerMinute } from "../../middlewares/rateLimit";
import {
    confirmCheckoutSession,
    createCheckoutSession,
    listFundings,
} from "./funding.controller";

const active = [authenticate, ...loadActiveUser];

export const paymentsRouter = Router();
paymentsRouter.post("/checkout-session", limitPerMinute(10), ...active, createCheckoutSession);
paymentsRouter.get("/checkout-session/:sessionId", ...active, confirmCheckoutSession);

export const fundingsRouter = Router();
fundingsRouter.get("/", ...active, listFundings);
