
import { Router } from "express";
import healthRouter from "../modules/health/health.route";
import { authenticate } from "../middlewares/auth";

const router = Router();

router.use("/health", healthRouter);

router.get("/auth-check", authenticate, (_req, res) => {
    res.status(200).json({
        success: true,
        message: "Authentication successful.",
        user: res.locals.authUser,
    });
});

export default router;
