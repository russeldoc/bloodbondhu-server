import type { ClientSession } from "mongodb";

import type { DonationRequest } from "../donation-requests/donation-requests.model.js";
import { donationRecords } from "./donation-records.model.js";

/** Saves the record for a completed donation. Safe to call more than once. */
export async function recordDonation(
    request: DonationRequest & { _id: NonNullable<DonationRequest["_id"]> },
    donatedAt: Date,
    session?: ClientSession,
): Promise<boolean> {
    if (!request.donorId) return false;

    const result = await donationRecords().updateOne(
        { requestId: request._id.toString() },
        {
            $setOnInsert: {
                donorId: request.donorId,
                requestId: request._id.toString(),
                donatedAt,
                donationDate: request.donationDate,
                recipientName: request.recipientName,
                hospitalName: request.hospitalName,
                recipientDistrict: request.recipientDistrict,
                recipientUpazila: request.recipientUpazila,
                bloodGroup: request.bloodGroup,
                requesterName: request.requesterName,
                createdAt: new Date(),
            },
        },
        { upsert: true, session },
    );

    return result.upsertedCount > 0;
}
