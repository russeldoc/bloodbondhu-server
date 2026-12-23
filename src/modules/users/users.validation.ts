import { z } from "zod";

import { BLOOD_GROUPS, USER_ROLES, USER_STATUSES } from "../../utils/constants.js";
import { paginationShape } from "../../utils/request.js";

const location = z.string().trim().min(1).max(100);

export const updateMyProfileSchema = z
    .object({
        name: z.string().trim().min(2).max(100).optional(),
        avatar: z.url({ protocol: /^https?$/ }).max(2000).optional(),
        bloodGroup: z.enum(BLOOD_GROUPS).optional(),
        donorSearchVisible: z.boolean().optional(),
        district: location.optional(),
        upazila: location.optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one profile field must be provided.",
    });

export const listUsersQuerySchema = z.object({
    role: z.enum(USER_ROLES).optional(),
    status: z.enum(USER_STATUSES).optional(),
    ...paginationShape,
});

// The search form has three filters and shows nothing until it is submitted.
export const donorSearchQuerySchema = z.object({
    bloodGroup: z.enum(BLOOD_GROUPS),
    district: location,
    upazila: location,
    ...paginationShape,
});

export const updateUserStatusSchema = z.object({ status: z.enum(USER_STATUSES) }).strict();

export const updateUserRoleSchema = z.object({ role: z.enum(USER_ROLES) }).strict();

export const updateUserRequestPermissionSchema = z
    .object({ canCreateDonationRequests: z.boolean() })
    .strict();
