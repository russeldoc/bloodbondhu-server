import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

import { resolveLocation } from "../modules/locations/locations.data.js";
import { BLOOD_GROUPS, USER_ROLES, USER_STATUSES } from "../utils/constants.js";
import { getMongoDatabase } from "./database.js";
import { env } from "./env.js";

function reject(message: string): never {
    throw new APIError("BAD_REQUEST", { message });
}

function isHttpUrl(value: unknown): boolean {
    if (typeof value !== "string" || value.length > 2000) return false;

    try {
        return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
        return false;
    }
}

export function createAuth() {
    return betterAuth({
        appName: "BloodBondhu",
        baseURL: env.BETTER_AUTH_URL,
        secret: env.BETTER_AUTH_SECRET,
        trustedOrigins: [env.CLIENT_ORIGIN],

        database: mongodbAdapter(getMongoDatabase()),

        emailAndPassword: {
            enabled: true,
        },

        // Profile changes go through PATCH /api/users/me, which validates them
        // and respects account blocking.
        disabledPaths: ["/update-user"],

        advanced:
            env.COOKIE_CROSS_SITE === "true"
                ? { defaultCookieAttributes: { sameSite: "none", secure: true } }
                : undefined,

        user: {
            additionalFields: {
                role: {
                    type: [...USER_ROLES],
                    required: false,
                    defaultValue: "donor",
                    input: false,
                },
                status: {
                    type: [...USER_STATUSES],
                    required: false,
                    defaultValue: "active",
                    input: false,
                },
                canCreateDonationRequests: {
                    type: "boolean",
                    required: false,
                    defaultValue: true,
                    input: false,
                },
                donorSearchVisible: {
                    type: "boolean",
                    required: false,
                    defaultValue: false,
                },
                bloodGroup: {
                    type: [...BLOOD_GROUPS],
                    required: true,
                },
                district: {
                    type: "string",
                    required: true,
                },
                upazila: {
                    type: "string",
                    required: true,
                },
            },
        },

        databaseHooks: {
            user: {
                create: {
                    before: async (user) => {
                        const input = user as typeof user & Record<string, unknown>;
                        const name = user.name?.trim() ?? "";

                        if (name.length < 2 || name.length > 100) {
                            reject("Name must be between 2 and 100 characters.");
                        }

                        if (!isHttpUrl(user.image)) {
                            reject("An avatar image URL is required.");
                        }

                        if (!(BLOOD_GROUPS as readonly unknown[]).includes(input.bloodGroup)) {
                            reject("Invalid blood group.");
                        }

                        const location = resolveLocation(
                            String(input.district),
                            String(input.upazila),
                        );

                        if (!location) {
                            reject("Invalid district and upazila combination.");
                        }

                        return { data: { ...user, ...location, name } };
                    },
                },
            },
        },

        plugins: [jwt()],
    });
}
