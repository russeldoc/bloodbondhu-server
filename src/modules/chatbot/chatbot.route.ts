import { Router } from "express";

import { limitPerMinute } from "../../middlewares/rateLimit";
import { chat } from "./chatbot.controller";

const router = Router();

router.post("/", limitPerMinute(10), chat);

export default router;
