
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

export const updateMyProfileSchema = z
    .object({
        name: z.string().trim().min(2).max(100).optional(),

        bloodGroup: z.enum(bloodGroups).optional(),

        district: z.string().trim().min(1).max(100).optional(),

        upazila: z.string().trim().min(1).max(100).optional(),
    })
    .strict()
    .refine(
        (data) => Object.keys(data).length > 0,
        {
            message: "At least one profile field must be provided.",
        },
    );

export type UpdateMyProfileInput = z.infer<
    typeof updateMyProfileSchema
>;
