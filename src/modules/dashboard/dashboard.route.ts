import { Router } from "express";

import { authenticate } from "../../middlewares/auth.js";
import { loadActiveUser, requireRoles } from "../../middlewares/authorization.js";
import { getRequestChart, getStats } from "./dashboard.controller.js";

const router = Router();

router.use(authenticate, ...loadActiveUser, requireRoles("admin", "volunteer"));
router.get("/stats", getStats);
router.get("/request-chart", getRequestChart);

export default router;
