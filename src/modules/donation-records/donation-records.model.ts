import type { ObjectId } from "mongodb";

import { getMongoDatabase } from "../../config/database.js";

/**
 * A permanent copy of a completed donation. It is kept separately from the
 * request, so it survives if the request is later deleted.
 */
export interface DonationRecord {
    _id?: ObjectId;
    donorId: string;
    requestId: string;
    donatedAt: Date;
    donationDate: Date;
    recipientName: string;
    hospitalName: string;
    recipientDistrict: string;
    recipientUpazila: string;
    bloodGroup: string;
    requesterName: string;
    createdAt: Date;
}

export const donationRecords = () =>
    getMongoDatabase().collection<DonationRecord>("donationRecord");
