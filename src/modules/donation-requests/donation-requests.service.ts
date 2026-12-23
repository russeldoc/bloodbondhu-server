import { ObjectId, type ClientSession } from "mongodb";

import { getMongoDatabase, runInTransaction } from "../../config/database.js";
import type { CurrentUser } from "../../middlewares/authorization.js";
import { ApiError } from "../../utils/ApiError.js";
import { addCalendarMonths, DONATION_COOLDOWN_MONTHS } from "../../utils/dates.js";
import { recordDonation } from "../donation-records/donation-records.service.js";
import { donationRequests, type DonationRequest } from "./donation-requests.model.js";

const users = () => getMongoDatabase().collection("user");

async function findRequest(requestId: ObjectId, session?: ClientSession) {
    const request = await donationRequests().findOne({ _id: requestId }, { session });

    if (!request) {
        throw new ApiError(404, "Donation request not found.");
    }

    return request;
}

/** Anyone manages their own requests (any role); admins manage all. */
export function canManage(request: DonationRequest, user: CurrentUser): boolean {
    return user.role === "admin" || request.createdBy === user.id;
}

/** Frees the donor's one-at-a-time reservation, if they still hold it. */
async function releaseDonor(
    request: DonationRequest & { _id: ObjectId },
    session: ClientSession,
    donated: boolean,
): Promise<void> {
    if (!request.donorId || !ObjectId.isValid(request.donorId)) return;

    const donorId = new ObjectId(request.donorId);
    const now = new Date();

    await users().updateOne(
        { _id: donorId, activeDonationRequestId: request._id },
        { $unset: { activeDonationRequestId: "" }, $set: { updatedAt: now } },
        { session },
    );

    if (donated) {
        await users().updateOne(
            { _id: donorId },
            { $set: { lastDonationAt: now, updatedAt: now } },
            { session },
        );
    }
}

export function acceptRequest(requestId: ObjectId, donor: CurrentUser) {
    return runInTransaction(async (session) => {
        const request = await findRequest(requestId, session);

        if (request.createdBy === donor.id) {
            throw new ApiError(403, "You cannot accept your own donation request.");
        }

        if (request.donationStatus !== "pending") {
            throw new ApiError(409, "This donation request is no longer available.");
        }

        const donorId = new ObjectId(donor.id);
        const account = await users().findOne({ _id: donorId }, { session });

        if (!account) {
            throw new ApiError(404, "Donor account not found.");
        }

        // A donor can only give blood of their own group (a recipient may need any group).
        if (!account.bloodGroup) {
            throw new ApiError(403, "Add your blood group to your profile before donating.");
        }

        if (account.bloodGroup !== request.bloodGroup) {
            throw new ApiError(
                403,
                `This request needs blood group ${request.bloodGroup}. Your blood group is ${account.bloodGroup}.`,
            );
        }

        if (account.activeDonationRequestId != null) {
            throw new ApiError(409, "You already have an active accepted donation request.");
        }

        const now = new Date();

        if (
            account.lastDonationAt instanceof Date &&
            now < addCalendarMonths(account.lastDonationAt, DONATION_COOLDOWN_MONTHS)
        ) {
            throw new ApiError(
                403,
                "You must wait three calendar months after your last completed donation before accepting another request.",
            );
        }

        // Both writes are in one transaction: concurrent accepts conflict and
        // retry, and the retry sees the new state.
        await users().updateOne(
            { _id: donorId },
            { $set: { activeDonationRequestId: requestId, updatedAt: now } },
            { session },
        );

        await donationRequests().updateOne(
            { _id: requestId },
            {
                $set: {
                    donationStatus: "inprogress",
                    donorId: donor.id,
                    donorName: donor.name,
                    donorEmail: donor.email,
                    acceptedAt: now,
                    updatedAt: now,
                },
            },
            { session },
        );

        return findRequest(requestId, session);
    });
}

export function changeStatus(
    requestId: ObjectId,
    user: CurrentUser,
    status: "done" | "canceled",
) {
    return runInTransaction(async (session) => {
        const request = await findRequest(requestId, session);
        const isStaff = user.role === "admin" || user.role === "volunteer";
        const isOwner = request.createdBy === user.id;
        const isAssignedDonor = request.donorId === user.id;

        if (!isStaff && !isOwner && !isAssignedDonor) {
            throw new ApiError(403, "You cannot change the status of this donation request.");
        }

        const from = request.donationStatus;

        if (status === "done" && from !== "inprogress") {
            throw new ApiError(409, "Only an in-progress request can be marked done.");
        }

        if (from !== "pending" && from !== "inprogress") {
            throw new ApiError(409, "Only pending or in-progress requests can be canceled.");
        }

        const now = new Date();

        await donationRequests().updateOne(
            { _id: requestId },
            {
                $set: {
                    donationStatus: status,
                    updatedAt: now,
                    ...(status === "done" ? { completedAt: now } : { canceledAt: now }),
                },
            },
            { session },
        );

        if (from === "inprogress") {
            await releaseDonor(request, session, status === "done");

            if (status === "done") {
                await recordDonation(request as DonationRequest & { _id: ObjectId }, now, session);
            }
        }

        return findRequest(requestId, session);
    });
}

export function deleteRequest(requestId: ObjectId, user: CurrentUser) {
    return runInTransaction(async (session) => {
        const request = await findRequest(requestId, session);

        if (!canManage(request, user)) {
            throw new ApiError(403, "You cannot delete this donation request.");
        }

        await donationRequests().deleteOne({ _id: requestId }, { session });

        if (request.donationStatus === "inprogress") {
            await releaseDonor(request, session, false);
        }
    });
}
