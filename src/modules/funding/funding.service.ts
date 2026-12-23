import { ObjectId } from "mongodb";
import Stripe from "stripe";

import { getMongoDatabase } from "../../config/database.js";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";

export const fundings = () => getMongoDatabase().collection("funding");
export const transactions = () => getMongoDatabase().collection("paymentTransaction");

let client: Stripe | undefined;

export function getStripe(): Stripe {
    if (!env.STRIPE_SECRET_KEY) {
        throw new ApiError(503, "Payments are not configured.");
    }

    client ??= new Stripe(env.STRIPE_SECRET_KEY);
    return client;
}

/** Total in major units. Pass a user ID to total only that person's contributions. */
export async function getTotalFunding(userId?: string): Promise<number> {
    const [row] = await fundings()
        .aggregate<{ total: number }>([
            { $match: { currency: env.FUNDING_CURRENCY, ...(userId && { userId }) } },
            { $group: { _id: null, total: { $sum: "$amountMinor" } } },
        ])
        .toArray();

    return (row?.total ?? 0) / 100;
}

/**
 * Records a contribution from a session that came from Stripe itself (a signed
 * webhook or a server-side retrieve). Safe to call any number of times.
 */
export async function recordPaidSession(session: Stripe.Checkout.Session): Promise<boolean> {
    const userId = session.metadata?.userId;

    if (
        session.metadata?.app !== "bloodbondhu" ||
        !userId ||
        session.payment_status !== "paid" ||
        !session.amount_total ||
        !session.currency
    ) {
        return false;
    }

    const user = await getMongoDatabase()
        .collection("user")
        .findOne({ _id: new ObjectId(userId) });
    const now = new Date();

    await fundings().updateOne(
        { stripeSessionId: session.id },
        {
            $setOnInsert: {
                stripeSessionId: session.id,
                userId,
                contributorName: user?.name ?? "Unknown",
                amountMinor: session.amount_total,
                currency: session.currency,
                fundedAt: now,
            },
        },
        { upsert: true },
    );

    await transactions().updateOne(
        { stripeSessionId: session.id },
        { $set: { status: "paid", updatedAt: now } },
    );

    return true;
}
