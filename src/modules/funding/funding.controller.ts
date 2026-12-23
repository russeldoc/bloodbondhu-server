import type { RequestHandler } from "express";
import type Stripe from "stripe";
import { z } from "zod";

import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";
import {
    getCurrentUser,
    paginate,
    paginationShape,
    parse,
} from "../../utils/request.js";
import {
    fundings,
    getStripe,
    getTotalFunding,
    recordPaidSession,
    transactions,
} from "./funding.service.js";

// Amounts are in major units (taka). Stripe expects the smallest unit.
const checkoutSchema = z
    .object({ amount: z.number().min(100).max(500_000).multipleOf(0.01) })
    .strict();

export const createCheckoutSession: RequestHandler = async (req, res) => {
    const user = getCurrentUser(res);
    const { amount } = parse(checkoutSchema, req.body, "Enter an amount from 100 to 500000.");
    const amountMinor = Math.round(amount * 100);

    const session = await getStripe().checkout.sessions.create({
        mode: "payment",
        customer_email: user.email,
        line_items: [
            {
                quantity: 1,
                price_data: {
                    currency: env.FUNDING_CURRENCY,
                    unit_amount: amountMinor,
                    product_data: { name: "BloodBondhu contribution" },
                },
            },
        ],
        metadata: { app: "bloodbondhu", userId: user.id },
        success_url: `${env.CLIENT_ORIGIN}/funding/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${env.CLIENT_ORIGIN}/funding?canceled=true`,
    });

    await transactions().insertOne({
        stripeSessionId: session.id,
        userId: user.id,
        amountMinor,
        currency: env.FUNDING_CURRENCY,
        status: "created",
        createdAt: new Date(),
        updatedAt: new Date(),
    });

    res.status(201).json({
        success: true,
        message: "Checkout session created.",
        checkout: { sessionId: session.id, url: session.url },
    });
};

/** Called by the success page, so a delayed webhook does not hide a payment. */
export const confirmCheckoutSession: RequestHandler = async (req, res) => {
    const user = getCurrentUser(res);
    const sessionId = String(req.params.sessionId);
    const own = await transactions().findOne({ stripeSessionId: sessionId, userId: user.id });

    if (!own) {
        throw new ApiError(404, "Payment not found.");
    }

    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    const paid = await recordPaidSession(session);

    res.json({
        success: true,
        message: paid ? "Payment confirmed." : "Payment has not been completed.",
        payment: { sessionId, paid },
    });
};

export const handleStripeWebhook: RequestHandler = async (req, res) => {
    if (!env.STRIPE_WEBHOOK_SECRET) {
        throw new ApiError(503, "Payment webhooks are not configured.");
    }

    let event: Stripe.Event;

    try {
        event = getStripe().webhooks.constructEvent(
            req.body,
            req.headers["stripe-signature"] ?? "",
            env.STRIPE_WEBHOOK_SECRET,
        );
    } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(400, "Invalid webhook signature.");
    }

    if (
        event.type === "checkout.session.completed" ||
        event.type === "checkout.session.async_payment_succeeded"
    ) {
        await recordPaidSession(event.data.object);
    }

    res.json({ received: true });
};

const listQuerySchema = z.object(paginationShape);

export const listFundings: RequestHandler = async (req, res) => {
    const { page, limit } = parse(listQuerySchema, req.query, "Invalid pagination.");

    // Admins and volunteers see every contribution. Everyone else sees only their own.
    const user = getCurrentUser(res);
    const everything = user.role === "admin" || user.role === "volunteer";
    const filter = everything ? {} : { userId: user.id };

    const [records, total, totalAmount] = await Promise.all([
        fundings()
            .find(filter)
            .sort({ fundedAt: -1, _id: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray(),
        fundings().countDocuments(filter),
        getTotalFunding(everything ? undefined : user.id),
    ]);

    res.json({
        success: true,
        message: "Funding records retrieved successfully.",
        pagination: paginate(page, limit, total),
        scope: everything ? "all" : "own",
        totalAmount,
        currency: env.FUNDING_CURRENCY,
        fundings: records.map((record) => ({
            id: record._id.toString(),
            contributorName: record.contributorName,
            amount: record.amountMinor / 100,
            currency: record.currency,
            fundedAt: record.fundedAt,
        })),
    });
};
