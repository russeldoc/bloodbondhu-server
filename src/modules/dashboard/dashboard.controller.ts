import type { RequestHandler } from "express";
import { z } from "zod";

import { getMongoDatabase } from "../../config/database.js";
import { env } from "../../config/env.js";
import { DONATION_STATUSES, TIME_ZONE } from "../../utils/constants.js";
import { parse } from "../../utils/request.js";
import { donationRequests } from "../donation-requests/donation-requests.model.js";
import { getTotalFunding } from "../funding/funding.service.js";

export const getStats: RequestHandler = async (_req, res) => {
    const users = getMongoDatabase().collection("user");

    const [totalUsers, totalDonors, byStatus, totalFunding] = await Promise.all([
        users.countDocuments(),
        users.countDocuments({ role: "donor" }),
        donationRequests()
            .aggregate<{ _id: string; count: number }>([
                { $group: { _id: "$donationStatus", count: { $sum: 1 } } },
            ])
            .toArray(),
        getTotalFunding(),
    ]);

    const requestsByStatus = Object.fromEntries(
        DONATION_STATUSES.map((status) => [
            status,
            byStatus.find((row) => row._id === status)?.count ?? 0,
        ]),
    );

    res.json({
        success: true,
        message: "Dashboard statistics retrieved successfully.",
        stats: {
            totalUsers,
            totalDonors,
            totalDonationRequests: byStatus.reduce((sum, row) => sum + row.count, 0),
            requestsByStatus,
            totalFunding,
            currency: env.FUNDING_CURRENCY,
        },
    });
};

const PERIODS = {
    daily: { unit: "day", days: 30 },
    weekly: { unit: "week", days: 7 * 12 },
    monthly: { unit: "month", days: 365 },
} as const;

const chartQuerySchema = z.object({
    period: z.enum(["daily", "weekly", "monthly"]).default("daily"),
});

export const getRequestChart: RequestHandler = async (req, res) => {
    const { period } = parse(chartQuerySchema, req.query, "Invalid chart period.");
    const { unit, days } = PERIODS[period];
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const rows = await donationRequests()
        .aggregate<{ _id: Date; count: number }>([
            { $match: { createdAt: { $gte: since } } },
            {
                $group: {
                    _id: {
                        $dateTrunc: {
                            date: "$createdAt",
                            unit,
                            timezone: TIME_ZONE,
                            startOfWeek: "sunday",
                        },
                    },
                    count: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
        ])
        .toArray();

    res.json({
        success: true,
        message: "Donation request chart retrieved successfully.",
        period,
        // Periods with no requests are omitted. `date` is the period's first day.
        data: rows.map((row) => ({
            date: new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(row._id),
            count: row.count,
        })),
    });
};
