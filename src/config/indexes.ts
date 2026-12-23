import type { IndexDescription } from "mongodb";

import { getMongoDatabase } from "./database.js";

const indexes: Record<string, IndexDescription[]> = {
    user: [
        { key: { email: 1 }, unique: true, name: "user_email_uidx" },
        {
            key: {
                bloodGroup: 1,
                district: 1,
                upazila: 1,
                role: 1,
                status: 1,
                donorSearchVisible: 1,
            },
        },
    ],
    donationRequest: [
        { key: { createdBy: 1, createdAt: -1 } },
        { key: { donationStatus: 1, createdAt: -1 } },
        { key: { createdAt: -1 } },
    ],
    donationRecord: [
        { key: { requestId: 1 }, unique: true },
        { key: { donorId: 1, donatedAt: -1 } },
    ],
    funding: [
        { key: { stripeSessionId: 1 }, unique: true },
        { key: { fundedAt: -1 } },
    ],
    paymentTransaction: [{ key: { stripeSessionId: 1 }, unique: true }],
};

export async function ensureIndexes(): Promise<void> {
    for (const [name, definitions] of Object.entries(indexes)) {
        for (const definition of definitions) {
            try {
                await getMongoDatabase().collection(name).createIndexes([definition]);
            } catch (error) {
                // Existing duplicate data must not stop the API from starting.
                console.warn(`Could not create an index on "${name}":`, error);
            }
        }
    }
}
