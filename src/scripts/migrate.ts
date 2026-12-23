/**
 * One-off migration from the earlier data shape. Dry run by default:
 *   npm run migrate            (report only)
 *   npm run migrate -- --apply (write changes; back up the database first)
 */
import mongoose from "mongoose";
import { ObjectId } from "mongodb";

import { connectDatabase, getMongoDatabase } from "../config/database.js";
import { donationRecords } from "../modules/donation-records/donation-records.model.js";
import { recordDonation } from "../modules/donation-records/donation-records.service.js";
import { resolveLocation } from "../modules/locations/locations.data.js";
import { TIME_ZONE } from "../utils/constants.js";
import { todayInDhaka } from "../utils/dates.js";

const apply = process.argv.includes("--apply");
const STATUS: Record<string, string> = {
    pending: "pending",
    accepted: "inprogress",
    completed: "done",
    cancelled: "canceled",
};

async function migrateUsers() {
    const users = getMongoDatabase().collection("user");

    for await (const user of users.find()) {
        const location = resolveLocation(String(user.district), String(user.upazila));

        if (!location) {
            console.log(`Fix by hand: ${user.email} has location "${user.district} / ${user.upazila}".`);
        } else if (location.district !== user.district || location.upazila !== user.upazila) {
            console.log(`Normalize location for ${user.email}.`);
            if (apply) await users.updateOne({ _id: user._id }, { $set: location });
        }

        if (!user.image) console.log(`Note: ${user.email} has no avatar.`);
    }
}

async function migrateRequests() {
    const users = getMongoDatabase().collection("user");
    const requests = getMongoDatabase().collection("donationRequest");
    const findUser = async (id: unknown) =>
        typeof id === "string" && ObjectId.isValid(id)
            ? users.findOne({ _id: new ObjectId(id) })
            : null;
    let count = 0;

    for await (const old of requests.find({ donationStatus: { $exists: false } })) {
        const requester = await findUser(old.createdBy);
        const donor = await findUser(old.acceptedBy);
        const date = old.donationDate instanceof Date ? old.donationDate : new Date();
        const district = String(old.district ?? "");
        const upazila = String(old.upazila ?? "");
        const location = resolveLocation(district, upazila);

        if (!location) {
            console.log(`Fix by hand: request ${old._id} has location "${district} / ${upazila}".`);
        }

        count += 1;
        if (!apply) continue;

        await requests.updateOne(
            { _id: old._id },
            {
                $set: {
                    requesterName: requester?.name ?? "Unknown",
                    requesterEmail: requester?.email ?? "",
                    recipientName: old.patientName,
                    recipientDistrict: location?.district ?? district,
                    recipientUpazila: location?.upazila ?? upazila,
                    requestMessage: old.message ?? "",
                    donationDate: new Date(todayInDhaka(date)),
                    donationTime: new Intl.DateTimeFormat("en-GB", {
                        timeZone: TIME_ZONE,
                        hour: "2-digit",
                        minute: "2-digit",
                        hourCycle: "h23",
                    }).format(date),
                    donationStatus: STATUS[old.status] ?? "pending",
                    donorId: old.acceptedBy ?? null,
                    donorName: donor?.name ?? null,
                    donorEmail: donor?.email ?? null,
                    ...(old.cancelledAt ? { canceledAt: old.cancelledAt } : {}),
                },
                $unset: {
                    patientName: "",
                    district: "",
                    upazila: "",
                    message: "",
                    status: "",
                    acceptedBy: "",
                    cancelledAt: "",
                },
            },
        );
    }

    console.log(`${count} donation request(s) ${apply ? "migrated" : "to migrate"}.`);
}

/** Creates records for donations completed before records existed. */
async function backfillDonationRecords() {
    const requests = getMongoDatabase().collection("donationRequest");
    let count = 0;

    for await (const request of requests.find({ donationStatus: "done", donorId: { $ne: null } })) {
        const exists = await donationRecords().findOne({ requestId: request._id.toString() });
        if (exists) continue;

        count += 1;
        if (apply) {
            await recordDonation(request as never, request.completedAt ?? request.updatedAt ?? new Date());
        }
    }

    console.log(`${count} donation record(s) ${apply ? "created" : "to create"}.`);
}

async function main() {
    await connectDatabase();
    await migrateUsers();
    await migrateRequests();
    await backfillDonationRecords();
    if (!apply) console.log("Dry run only. Nothing was changed.");
    await mongoose.disconnect();
}

main().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
});
