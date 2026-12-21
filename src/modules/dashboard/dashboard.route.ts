import { Router } from "express";

import { authenticate } from "../../middlewares/auth";
import { loadActiveUser, requireRoles } from "../../middlewares/authorization";
import { getRequestChart, getStats } from "./dashboard.controller";

const router = Router();

router.use(authenticate, ...loadActiveUser, requireRoles("admin", "volunteer"));
router.get("/stats", getStats);
router.get("/request-chart", getRequestChart);

export default router;
