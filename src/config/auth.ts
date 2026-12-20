
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

import { getMongoDatabase } from "./database";
import { env } from "./env";

export function createAuth() {
    return betterAuth({
        appName: "BloodBondhu",
        baseURL: env.BETTER_AUTH_URL,
        secret: env.BETTER_AUTH_SECRET,

        database: mongodbAdapter(getMongoDatabase()),

        emailAndPassword: {
            enabled: true,
        },

        user: {
            additionalFields: {
                role: {
                    type: ["donor", "volunteer", "admin"],
                    required: false,
                    defaultValue: "donor",
                    input: false,
                },
                status: {
                    type: ["active", "blocked"],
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
                bloodGroup: {
                    type: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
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

        plugins: [jwt()],
    });
}
