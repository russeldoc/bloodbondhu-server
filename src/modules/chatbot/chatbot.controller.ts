import type { RequestHandler } from "express";
import { z } from "zod";

import { parse } from "../../utils/request.js";
import { askGemini, DISCLAIMER } from "./chatbot.service.js";

const chatSchema = z
    .object({
        message: z.string().trim().min(1).max(1000),
        history: z
            .array(
                z
                    .object({
                        role: z.enum(["user", "assistant"]),
                        text: z.string().trim().min(1).max(4000),
                    })
                    .strict(),
            )
            .max(10)
            .default([]),
    })
    .strict();

export const chat: RequestHandler = async (req, res) => {
    const { message, history } = parse(chatSchema, req.body, "Invalid chat message.");
    const reply = await askGemini(message, history);

    res.json({ success: true, message: "Reply generated.", reply, disclaimer: DISCLAIMER });
};
