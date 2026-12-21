import type { Request, RequestHandler, Response } from "express";

import type { CurrentUser } from "../../middlewares/authorization";
import { ApiError } from "../../utils/ApiError";
import { todayInDhaka } from "../../utils/dates";
import { getCurrentUser, paginate, parse, parseId, withId } from "../../utils/request";
import { findDistrict, resolveLocation } from "../locations/locations.data";
import { donationRequests, type DonationRequest } from "./donation-requests.model";
import {
    acceptRequest,
    canManage,
    changeStatus,
    deleteRequest,
} from "./donation-requests.service";
import {
    createDonationRequestSchema,
    listDonationRequestsQuerySchema,
    updateDonationRequestSchema,
    updateDonationStatusSchema,
} from "./donation-requests.validation";

const requestId = (req: Request) => parseId(req.params.id, "donation request ID");

/** Contact details of both parties are shown only to people involved and staff. */
function present(request: DonationRequest, user: CurrentUser) {
    const document = withId(request as DonationRequest & { _id: NonNullable<DonationRequest["_id"]> });
    const involved =
        user.role !== "donor" ||
        request.createdBy === user.id ||
        request.donorId === user.id;

    return {
        ...document,
        donationDate: request.donationDate.toISOString().slice(0, 10),
        ...(involved ? {} : { donorId: null, donorName: null, donorEmail: null }),
    };
}

function send(res: Response, message: string, request: DonationRequest, status = 200) {
    res.status(status).json({
        success: true,
        message,
        donationRequest: present(request, getCurrentUser(res)),
    });
}

function requireLocation(district: string, upazila: string) {
    const location = resolveLocation(district, upazila);

    if (!location) {
        throw new ApiError(400, "Invalid district and upazila combination.");
    }

    return { recipientDistrict: location.district, recipientUpazila: location.upazila };
}

function requireUpcoming(date: string): Date {
    if (date < todayInDhaka()) {
        throw new ApiError(400, "The donation date cannot be in the past.");
    }

    return new Date(date);
}

async function findPage(query: unknown, scope: Partial<DonationRequest> = {}) {
    const { bloodGroup, district, upazila, status, page, limit } = parse(
        listDonationRequestsQuerySchema,
        query,
        "Invalid donation request filters.",
    );
    const location = district && upazila ? resolveLocation(district, upazila) : null;
    const districtName = district && (location?.district ?? findDistrict(district)?.name ?? district);

    const filter = {
        ...(bloodGroup && { bloodGroup }),
        ...(districtName && { recipientDistrict: districtName }),
        ...(upazila && { recipientUpazila: location?.upazila ?? upazila }),
        ...(status && { donationStatus: status }),
        // The scope comes last so query parameters can never widen it.
        ...scope,
    };

    const [requests, total] = await Promise.all([
        donationRequests()
            .find(filter)
            .sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray(),
        donationRequests().countDocuments(filter),
    ]);

    return { requests, pagination: paginate(page, limit, total) };
}

async function listFor(res: Response, query: unknown, scope?: Partial<DonationRequest>) {
    const { requests, pagination } = await findPage(query, scope);

    res.json({
        success: true,
        message: "Donation requests retrieved successfully.",
        pagination,
        donationRequests: requests.map((r) => present(r, getCurrentUser(res))),
    });
}

export const listPublicRequests: RequestHandler = async (req, res) => {
    const { requests, pagination } = await findPage(req.query, { donationStatus: "pending" });

    res.json({
        success: true,
        message: "Pending donation requests retrieved successfully.",
        pagination,
        donationRequests: requests.map((r) => ({
            id: r._id.toString(),
            recipientName: r.recipientName,
            recipientDistrict: r.recipientDistrict,
            recipientUpazila: r.recipientUpazila,
            bloodGroup: r.bloodGroup,
            donationDate: r.donationDate.toISOString().slice(0, 10),
            donationTime: r.donationTime,
        })),
    });
};

export const listMyRequests: RequestHandler = async (req, res) => {
    await listFor(res, req.query, { createdBy: getCurrentUser(res).id });
};

export const listAllRequests: RequestHandler = async (req, res) => {
    await listFor(res, req.query);
};

export const getDonationRequestById: RequestHandler = async (req, res) => {
    const request = await donationRequests().findOne({ _id: requestId(req) });

    if (!request) {
        throw new ApiError(404, "Donation request not found.");
    }

    send(res, "Donation request retrieved successfully.", request);
};

export const createDonationRequest: RequestHandler = async (req, res) => {
    const user = getCurrentUser(res);

    if (user.role === "volunteer") {
        throw new ApiError(403, "Volunteers can only view requests and update their status.");
    }

    if (!user.canCreateDonationRequests) {
        throw new ApiError(
            403,
            "You are not allowed to create donation requests. Please contact an administrator.",
        );
    }

    const input = parse(createDonationRequestSchema, req.body, "Invalid donation request data.");
    const now = new Date();

    const request: DonationRequest = {
        ...input,
        ...requireLocation(input.recipientDistrict, input.recipientUpazila),
        donationDate: requireUpcoming(input.donationDate),
        createdBy: user.id,
        requesterName: user.name,
        requesterEmail: user.email,
        donationStatus: "pending",
        donorId: null,
        donorName: null,
        donorEmail: null,
        createdAt: now,
        updatedAt: now,
    };

    // insertOne adds _id to the object it is given.
    await donationRequests().insertOne(request);

    send(res, "Donation request created successfully.", request, 201);
};

export const updateDonationRequest: RequestHandler = async (req, res) => {
    const user = getCurrentUser(res);
    const _id = requestId(req);
    const input = parse(
        updateDonationRequestSchema,
        req.body,
        "Invalid donation request update data.",
    );
    const existing = await donationRequests().findOne({ _id });

    if (!existing) {
        throw new ApiError(404, "Donation request not found.");
    }

    if (!canManage(existing, user)) {
        throw new ApiError(403, "You cannot update this donation request.");
    }

    if (
        existing.donationStatus !== "pending" &&
        input.bloodGroup &&
        input.bloodGroup !== existing.bloodGroup
    ) {
        throw new ApiError(409, "Blood group cannot change once a request is no longer pending.");
    }

    const { donationDate, ...rest } = input;
    // An edit form resends the old date, so only a changed date is checked.
    const newDate =
        donationDate && donationDate !== existing.donationDate.toISOString().slice(0, 10)
            ? requireUpcoming(donationDate)
            : undefined;
    const location =
        input.recipientDistrict || input.recipientUpazila
            ? requireLocation(
                  input.recipientDistrict ?? existing.recipientDistrict,
                  input.recipientUpazila ?? existing.recipientUpazila,
              )
            : {};

    const updated = await donationRequests().findOneAndUpdate(
        { _id, donationStatus: existing.donationStatus },
        {
            $set: {
                ...rest,
                ...location,
                ...(newDate && { donationDate: newDate }),
                updatedAt: new Date(),
            },
        },
        { returnDocument: "after" },
    );

    if (!updated) {
        throw new ApiError(409, "This donation request changed. Reload it and try again.");
    }

    send(res, "Donation request updated successfully.", updated);
};

export const removeDonationRequest: RequestHandler = async (req, res) => {
    await deleteRequest(requestId(req), getCurrentUser(res));
    res.json({ success: true, message: "Donation request deleted successfully." });
};

export const acceptDonationRequest: RequestHandler = async (req, res) => {
    const request = await acceptRequest(requestId(req), getCurrentUser(res));
    send(res, "Donation request accepted successfully.", request);
};

export const updateDonationStatus: RequestHandler = async (req, res) => {
    const id = requestId(req);
    const { status } = parse(updateDonationStatusSchema, req.body, "Invalid donation status.");
    const request = await changeStatus(id, getCurrentUser(res), status);

    send(res, "Donation request status updated successfully.", request);
};

/** Shortcuts kept for the earlier /complete and /cancel routes. */
export const setStatus =
    (status: "done" | "canceled"): RequestHandler =>
    async (req, res) => {
        const request = await changeStatus(requestId(req), getCurrentUser(res), status);
        send(res, "Donation request status updated successfully.", request);
    };
