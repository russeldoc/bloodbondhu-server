import type { RequestHandler } from "express";
import { ObjectId } from "mongodb";

import { getMongoDatabase } from "../../config/database";
import { toCurrentUser } from "../../middlewares/authorization";
import { ApiError } from "../../utils/ApiError";
import { addCalendarMonths, DONATION_COOLDOWN_MONTHS } from "../../utils/dates";
import { getCurrentUser, paginate, parse, parseId } from "../../utils/request";
import { resolveLocation } from "../locations/locations.data";
import {
    donorSearchQuerySchema,
    listUsersQuerySchema,
    updateMyProfileSchema,
    updateUserRequestPermissionSchema,
    updateUserRoleSchema,
    updateUserStatusSchema,
} from "./users.validation";

const users = () => getMongoDatabase().collection("user");

async function updateUser(id: ObjectId, fields: Record<string, unknown>) {
    const updated = await users().findOneAndUpdate(
        { _id: id },
        { $set: { ...fields, updatedAt: new Date() } },
        { returnDocument: "after" },
    );

    if (!updated) {
        throw new ApiError(404, "User not found.");
    }

    return toCurrentUser(updated);
}

export const getMyProfile: RequestHandler = (_req, res) => {
    res.json({
        success: true,
        message: "Profile retrieved successfully.",
        user: getCurrentUser(res),
    });
};

export const updateMyProfile: RequestHandler = async (req, res) => {
    const currentUser = getCurrentUser(res);
    const { avatar, ...fields } = parse(
        updateMyProfileSchema,
        req.body,
        "Invalid profile update data.",
    );

    if (fields.donorSearchVisible !== undefined && currentUser.role !== "donor") {
        throw new ApiError(403, "Only donors can change donor search visibility.");
    }

    if (fields.district !== undefined || fields.upazila !== undefined) {
        const location = resolveLocation(
            fields.district ?? currentUser.district ?? "",
            fields.upazila ?? currentUser.upazila ?? "",
        );

        if (!location) {
            throw new ApiError(400, "Invalid district and upazila combination.");
        }

        Object.assign(fields, location);
    }

    const user = await updateUser(new ObjectId(currentUser.id), {
        ...fields,
        // Better Auth stores the avatar in its `image` field.
        ...(avatar ? { image: avatar } : {}),
    });

    res.json({ success: true, message: "Profile updated successfully.", user });
};

export const listUsers: RequestHandler = async (req, res) => {
    const { role, status, page, limit } = parse(
        listUsersQuerySchema,
        req.query,
        "Invalid user listing filters.",
    );
    const filter = { ...(role && { role }), ...(status && { status }) };

    const [documents, total] = await Promise.all([
        users()
            .find(filter)
            .sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray(),
        users().countDocuments(filter),
    ]);

    res.json({
        success: true,
        message: "Users retrieved successfully.",
        pagination: paginate(page, limit, total),
        users: documents.map((user) => ({ ...toCurrentUser(user), createdAt: user.createdAt })),
    });
};

export const updateUserStatus: RequestHandler = async (req, res) => {
    const id = parseId(req.params.id, "user ID");
    const { status } = parse(updateUserStatusSchema, req.body, "Invalid user status.");

    if (id.toString() === getCurrentUser(res).id && status === "blocked") {
        throw new ApiError(400, "You cannot block your own account.");
    }

    const user = await updateUser(id, { status });

    res.json({
        success: true,
        message: `User ${status === "blocked" ? "blocked" : "activated"} successfully.`,
        user,
    });
};

export const updateUserRole: RequestHandler = async (req, res) => {
    const id = parseId(req.params.id, "user ID");
    const { role } = parse(updateUserRoleSchema, req.body, "Invalid user role.");

    if (id.toString() === getCurrentUser(res).id) {
        throw new ApiError(400, "You cannot change your own role.");
    }

    const user = await updateUser(id, { role });

    res.json({ success: true, message: "User role updated successfully.", user });
};

export const updateUserRequestPermission: RequestHandler = async (req, res) => {
    const id = parseId(req.params.id, "user ID");
    const fields = parse(
        updateUserRequestPermissionSchema,
        req.body,
        "Invalid donation request permission.",
    );
    const user = await updateUser(id, fields);

    res.json({
        success: true,
        message: fields.canCreateDonationRequests
            ? "Donation request creation permission enabled."
            : "Donation request creation permission disabled.",
        user,
    });
};

export const searchDonors: RequestHandler = async (req, res) => {
    const { bloodGroup, district, upazila, page, limit } = parse(
        donorSearchQuerySchema,
        req.query,
        "Choose a blood group, district and upazila.",
    );
    const location = resolveLocation(district, upazila);

    if (!location) {
        throw new ApiError(400, "Invalid district and upazila combination.");
    }

    const filter = {
        role: "donor",
        status: "active",
        donorSearchVisible: true,
        bloodGroup,
        ...location,
        // Eligible: not already committed to a request, and past the cooldown.
        activeDonationRequestId: null,
        $or: [
            { lastDonationAt: null },
            { lastDonationAt: { $lte: addCalendarMonths(new Date(), -DONATION_COOLDOWN_MONTHS) } },
        ],
    };

    const [donors, total] = await Promise.all([
        users()
            .find(filter, {
                projection: { _id: 0, name: 1, bloodGroup: 1, district: 1, upazila: 1 },
            })
            .sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray(),
        users().countDocuments(filter),
    ]);

    res.json({
        success: true,
        message: "Donors retrieved successfully.",
        pagination: paginate(page, limit, total),
        donors,
    });
};
