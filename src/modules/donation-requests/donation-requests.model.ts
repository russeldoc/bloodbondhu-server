import type { ObjectId } from "mongodb";

import { getMongoDatabase } from "../../config/database.js";
import type { DonationStatus } from "../../utils/constants.js";

export interface DonationRequest {
    _id?: ObjectId;
    createdBy: string;
    requesterName: string;
    requesterEmail: string;
    recipientName: string;
    recipientDistrict: string;
    recipientUpazila: string;
    hospitalName: string;
    fullAddress: string;
    bloodGroup: string;
    donationDate: Date;
    donationTime: string;
    requestMessage: string;
    units?: number;
    contactNumber?: string;
    donationStatus: DonationStatus;
    donorId: string | null;
    donorName: string | null;
    donorEmail: string | null;
    acceptedAt?: Date;
    completedAt?: Date;
    canceledAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

export const donationRequests = () =>
    getMongoDatabase().collection<DonationRequest>("donationRequest");
