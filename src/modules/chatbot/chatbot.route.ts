import { Router } from "express";

import { limitPerMinute } from "../../middlewares/rateLimit.js";
import { chat } from "./chatbot.controller.js";

const router = Router();

router.post("/", limitPerMinute(10), chat);

export default router;
