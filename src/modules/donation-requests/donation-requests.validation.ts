import { z } from "zod";

import { BLOOD_GROUPS, DONATION_STATUSES } from "../../utils/constants.js";
import { paginationShape } from "../../utils/request.js";

const text = (min: number, max: number) => z.string().trim().min(min).max(max);

const fields = {
    recipientName: text(2, 100),
    recipientDistrict: text(1, 100),
    recipientUpazila: text(1, 100),
    hospitalName: text(2, 150),
    fullAddress: text(5, 300),
    bloodGroup: z.enum(BLOOD_GROUPS),
    donationDate: z.iso.date(),
    donationTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:mm."),
    requestMessage: text(1, 500),
    // Not required by the assignment; kept from the earlier implementation.
    units: z.number().int().min(1).max(10).optional(),
    contactNumber: text(7, 20).optional(),
};

export const createDonationRequestSchema = z.object(fields).strict();

export const updateDonationRequestSchema = z
    .object(fields)
    .partial()
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided.",
    });

export const listDonationRequestsQuerySchema = z.object({
    bloodGroup: z.enum(BLOOD_GROUPS).optional(),
    district: text(1, 100).optional(),
    upazila: text(1, 100).optional(),
    status: z.enum(DONATION_STATUSES).optional(),
    ...paginationShape,
});

export const updateDonationStatusSchema = z
    .object({ status: z.enum(["done", "canceled"]) })
    .strict();
