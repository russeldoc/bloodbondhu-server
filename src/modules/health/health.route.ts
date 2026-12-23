import { Router } from "express";
import { getDatabaseStatus } from "../../config/database.js";


const router = Router();

router.get("/", (_req, res) => {
  const database = getDatabaseStatus();
  const healthy = database === "connected";

  res.status(healthy ? 200 : 503).json({
    success: healthy,
    message: healthy ? "BloodBondhu API is healthy" : "Database is not connected",
    data: {
      service: "bloodbondhu-server",
      database,
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
