import { Router } from "express";

import { authenticate } from "../../middlewares/auth.js";
import { loadActiveUser } from "../../middlewares/authorization.js";
import { limitPerMinute } from "../../middlewares/rateLimit.js";
import {
    confirmCheckoutSession,
    createCheckoutSession,
    listFundings,
} from "./funding.controller.js";

const active = [authenticate, ...loadActiveUser];

export const paymentsRouter = Router();
paymentsRouter.post("/checkout-session", limitPerMinute(10), ...active, createCheckoutSession);
paymentsRouter.get("/checkout-session/:sessionId", ...active, confirmCheckoutSession);

export const fundingsRouter = Router();
fundingsRouter.get("/", ...active, listFundings);
