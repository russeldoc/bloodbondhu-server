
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

export const listUsersQuerySchema = z.object({
    role: z.enum(["donor", "volunteer", "admin"]).optional(),

    status: z.enum(["active", "blocked"]).optional(),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const updateUserStatusSchema = z
    .object({
        status: z.enum(["active", "blocked"]),
    })
    .strict();

export type UpdateUserStatusInput = z.infer<
    typeof updateUserStatusSchema
>;

export const updateUserRoleSchema = z
    .object({
        role: z.enum(["donor", "volunteer", "admin"]),
    })
    .strict();

export type UpdateUserRoleInput = z.infer<
    typeof updateUserRoleSchema
>;

export const updateUserRequestPermissionSchema = z
    .object({
        canCreateDonationRequests: z.boolean(),
    })
    .strict();

export type UpdateUserRequestPermissionInput = z.infer<
    typeof updateUserRequestPermissionSchema
>;