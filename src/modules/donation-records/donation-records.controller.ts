import type { RequestHandler } from "express";
import { ObjectId } from "mongodb";
import { z } from "zod";

import { getMongoDatabase } from "../../config/database.js";
import { ApiError } from "../../utils/ApiError.js";
import { addCalendarMonths, DONATION_COOLDOWN_MONTHS } from "../../utils/dates.js";
import { getCurrentUser, paginate, paginationShape, parse, parseId, withId } from "../../utils/request.js";
import { donationRecords } from "./donation-records.model.js";

const querySchema = z.object(paginationShape);

async function respond(donorId: ObjectId, query: unknown, res: Parameters<RequestHandler>[1]) {
    const { page, limit } = parse(querySchema, query, "Invalid pagination.");
    const donor = await getMongoDatabase()
        .collection("user")
        .findOne({ _id: donorId }, { projection: { name: 1, bloodGroup: 1 } });

    if (!donor) {
        throw new ApiError(404, "User not found.");
    }

    const filter = { donorId: donorId.toString() };
    const [records, total, latest] = await Promise.all([
        donationRecords()
            .find(filter)
            .sort({ donatedAt: -1, _id: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray(),
        donationRecords().countDocuments(filter),
        donationRecords().find(filter).sort({ donatedAt: -1 }).limit(1).next(),
    ]);

    const lastDonationAt = latest?.donatedAt ?? null;
    const nextEligibleAt = lastDonationAt
        ? addCalendarMonths(lastDonationAt, DONATION_COOLDOWN_MONTHS)
        : null;

    res.json({
        success: true,
        message: "Donation records retrieved successfully.",
        donor: { id: donorId.toString(), name: donor.name, bloodGroup: donor.bloodGroup },
        summary: {
            totalDonations: total,
            lastDonationAt,
            nextEligibleAt,
            eligibleNow: !nextEligibleAt || nextEligibleAt <= new Date(),
        },
        pagination: paginate(page, limit, total),
        donations: records.map((record) => {
            const { donorId: _donor, ...rest } = withId(record as typeof record & { _id: ObjectId });
            return {
                ...rest,
                donationDate: record.donationDate.toISOString().slice(0, 10),
            };
        }),
    });
}

export const listMyDonations: RequestHandler = (req, res) =>
    respond(new ObjectId(getCurrentUser(res).id), req.query, res);

/** Admin only: the route restricts who can reach this. */
export const listDonationsOfUser: RequestHandler = (req, res) =>
    respond(parseId(req.params.id, "user ID"), req.query, res);
