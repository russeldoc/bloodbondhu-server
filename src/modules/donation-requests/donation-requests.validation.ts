import { z } from "zod";

const bloodGroups = [
    "A+",
    "A-",
    "B+",
    "B-",
    "AB+",
    "AB-",
    "O+",
    "O-",
] as const;

export const createDonationRequestSchema = z
    .object({
        patientName: z.string().trim().min(2).max(100),
        bloodGroup: z.enum(bloodGroups),
        units: z.number().int().min(1).max(10),
        hospitalName: z.string().trim().min(2).max(150),
        district: z.string().trim().min(1).max(100),
        upazila: z.string().trim().min(1).max(100),
        fullAddress: z.string().trim().min(5).max(300),
        donationDate: z.iso.datetime(),
        contactNumber: z.string().trim().min(7).max(20),
        message: z.string().trim().max(500).optional(),
    })
    .strict();

export const updateDonationRequestSchema = z
    .object({
        patientName: z.string().trim().min(2).max(100).optional(),
        bloodGroup: z.enum(bloodGroups).optional(),
        units: z.number().int().min(1).max(10).optional(),
        hospitalName: z.string().trim().min(2).max(150).optional(),
        district: z.string().trim().min(1).max(100).optional(),
        upazila: z.string().trim().min(1).max(100).optional(),
        fullAddress: z.string().trim().min(5).max(300).optional(),
        donationDate: z.iso.datetime().optional(),
        contactNumber: z.string().trim().min(7).max(20).optional(),
        message: z.string().trim().max(500).optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided.",
    });

export const listDonationRequestsQuerySchema = z.object({
    bloodGroup: z.enum(bloodGroups).optional(),
    district: z.string().trim().min(1).max(100).optional(),
    upazila: z.string().trim().min(1).max(100).optional(),
    status: z
        .enum(["pending", "accepted", "completed", "cancelled"])
        .optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
});

// export const updateDonationRequestStatusSchema = z
//     .object({
//         status: z.enum(["pending", "accepted", "completed", "cancelled"]),
//     })
//     .strict();