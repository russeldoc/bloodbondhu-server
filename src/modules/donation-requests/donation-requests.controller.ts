import { ObjectId } from "mongodb";
import type { RequestHandler } from "express";

import {
    getMongoClient,
    getMongoDatabase,
} from "../../config/database";
import {
    createDonationRequestSchema,
    listDonationRequestsQuerySchema,
    updateDonationRequestSchema,
    // updateDonationRequestStatusSchema,
} from "./donation-requests.validation";

type AcceptOutcome =
    | "accepted"
    | "not-found"
    | "not-pending"
    | "not-eligible"
    | "active-donation"
    | "reservation-conflict";

type CompleteOutcome =
    | "completed"
    | "not-found"
    | "not-assigned"
    | "not-active";

type CancelOutcome =
    | "cancelled"
    | "not-found"
    | "forbidden"
    | "not-cancellable"
    | "reservation-conflict";

const OBJECT_ID_HEX_REGEX = /^[0-9a-fA-F]{24}$/;

function parseObjectIdParam(
    value: string | string[] | undefined,
): { id: string; objectId: ObjectId } | null {
    if (typeof value !== "string" || !OBJECT_ID_HEX_REGEX.test(value)) {
        return null;
    }

    return {
        id: value,
        objectId: new ObjectId(value),
    };
}

function addThreeCalendarMonths(date: Date): Date {
    const result = new Date(date);
    const originalDay = result.getUTCDate();

    result.setUTCDate(1);
    result.setUTCMonth(result.getUTCMonth() + 3);

    const lastDayOfTargetMonth = new Date(
        Date.UTC(
            result.getUTCFullYear(),
            result.getUTCMonth() + 1,
            0,
        ),
    ).getUTCDate();

    result.setUTCDate(
        Math.min(originalDay, lastDayOfTargetMonth),
    );

    return result;
}

// Create a donation request
export const createDonationRequest: RequestHandler = async (
    req,
    res,
    next,
) => {
    try {
        const currentUser = res.locals.currentUser;

        if (!currentUser) {
            res.status(401).json({
                success: false,
                message: "Authentication required.",
            });
            return;
        }

        if (currentUser.canCreateDonationRequests === false) {
            res.status(403).json({
                success: false,
                message: "You are not allowed to create donation requests. Please contact an administrator.",
            });
            return;
        }

        const validation = createDonationRequestSchema.safeParse(req.body);

        if (!validation.success) {
            res.status(400).json({
                success: false,
                message: "Invalid donation request data.",
                errors: validation.error.flatten(),
            });
            return;
        }

        const collection = getMongoDatabase().collection("donationRequest");

        const result = await collection.insertOne({
            ...validation.data,
            donationDate: new Date(validation.data.donationDate),
            createdBy: currentUser.id,
            status: "pending",
            createdAt: new Date(),
            updatedAt: new Date(),
        });

        const createdRequest = await collection.findOne({
            _id: result.insertedId,
        });

        if (!createdRequest) {
            res.status(500).json({
                success: false,
                message: "Donation request could not be retrieved.",
            });
            return;
        }

        const { _id, ...requestData } = createdRequest;

        res.status(201).json({
            success: true,
            message: "Donation request created successfully.",
            donationRequest: {
                id: _id.toString(),
                ...requestData,
            },
        });
    } catch (error) {
        next(error);
    }
};

// Get all donation requests with filters and pagination
export const listDonationRequests: RequestHandler = async (
    req,
    res,
    next,
) => {
    try {
        const validation = listDonationRequestsQuerySchema.safeParse(
            req.query,
        );

        if (!validation.success) {
            res.status(400).json({
                success: false,
                message: "Invalid donation request filters.",
                errors: validation.error.flatten(),
            });
            return;
        }

        const {
            bloodGroup,
            district,
            upazila,
            status,
            page,
            limit,
        } = validation.data;

        const filter: {
            bloodGroup?: string;
            district?: string;
            upazila?: string;
            status?: string;
        } = {};

        if (bloodGroup) filter.bloodGroup = bloodGroup;
        if (district) filter.district = district;
        if (upazila) filter.upazila = upazila;
        if (status) filter.status = status;

        const collection = getMongoDatabase().collection("donationRequest");

        const [requests, total] = await Promise.all([
            collection
                .find(filter)
                .sort({ createdAt: -1, _id: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .toArray(),

            collection.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            message: "Donation requests retrieved successfully.",
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
            donationRequests: requests.map((request) => {
                const { _id, ...requestData } = request;

                return {
                    id: _id.toString(),
                    ...requestData,
                };
            }),
        });
    } catch (error) {
        next(error);
    }
};

// Get a single donation request
export const getDonationRequestById: RequestHandler = async (
    req,
    res,
    next,
) => {
    try {
        const parsedRequest = parseObjectIdParam(req.params.id);

        if (!parsedRequest) {
            res.status(400).json({
                success: false,
                message: "Invalid donation request ID.",
            });
            return;
        }

        const request = await getMongoDatabase()
            .collection("donationRequest")
            .findOne({
                _id: parsedRequest.objectId,
            });

        if (!request) {
            res.status(404).json({
                success: false,
                message: "Donation request not found.",
            });
            return;
        }

        const { _id, ...requestData } = request;

        res.status(200).json({
            success: true,
            message: "Donation request retrieved successfully.",
            donationRequest: {
                id: _id.toString(),
                ...requestData,
            },
        });
    } catch (error) {
        next(error);
    }
};

// Update a user's own pending donation request
export const updateDonationRequest: RequestHandler = async (
    req,
    res,
    next,
) => {
    try {
        const currentUser = res.locals.currentUser;

        if (!currentUser) {
            res.status(401).json({
                success: false,
                message: "Authentication required.",
            });
            return;
        }

        const parsedRequest = parseObjectIdParam(req.params.id);

        if (!parsedRequest) {
            res.status(400).json({
                success: false,
                message: "Invalid donation request ID.",
            });
            return;
        }

        const validation = updateDonationRequestSchema.safeParse(req.body);

        if (!validation.success) {
            res.status(400).json({
                success: false,
                message: "Invalid donation request update data.",
                errors: validation.error.flatten(),
            });
            return;
        }

        const collection = getMongoDatabase().collection("donationRequest");
        const objectId = parsedRequest.objectId;

        const existingRequest = await collection.findOne({
            _id: objectId,
        });

        if (!existingRequest) {
            res.status(404).json({
                success: false,
                message: "Donation request not found.",
            });
            return;
        }

        const isAdmin = currentUser.role === "admin";
        const isOwner = existingRequest.createdBy === currentUser.id;

        if (!isOwner && !isAdmin) {
            res.status(403).json({
                success: false,
                message: "You cannot update this donation request.",
            });
            return;
        }
        if (existingRequest.status !== "pending") {
            res.status(400).json({
                success: false,
                message: "Only pending requests can be updated.",
            });
            return;
        }

        const updateData = {
            ...validation.data,
            ...(validation.data.donationDate
                ? {
                    donationDate: new Date(
                        validation.data.donationDate,
                    ),
                }
                : {}),
            updatedAt: new Date(),
        };

        const updateResult = await collection.updateOne(
            {
                _id: objectId,
                status: "pending",
            },
            {
                $set: updateData,
            },
        );

        if (updateResult.matchedCount === 0) {
            res.status(409).json({
                success: false,
                message: "This donation request is no longer pending and cannot be updated.",
            });
            return;
        }

        const updatedRequest = await collection.findOne({
            _id: objectId,
        });

        if (!updatedRequest) {
            res.status(404).json({
                success: false,
                message: "Donation request not found after update.",
            });
            return;
        }

        const { _id, ...requestData } = updatedRequest;

        res.status(200).json({
            success: true,
            message: "Donation request updated successfully.",
            donationRequest: {
                id: _id.toString(),
                ...requestData,
            },
        });
    } catch (error) {
        next(error);
    }
};

// Admin: update donation request status
// export const updateDonationRequestStatus: RequestHandler = async (
//     req,
//     res,
//     next,
// ) => {
//     try {
//         const parsedRequest = parseObjectIdParam(req.params.id);

//         if (!parsedRequest) {
//             res.status(400).json({
//                 success: false,
//                 message: "Invalid donation request ID.",
//             });
//             return;
//         }

//         const validation = updateDonationRequestStatusSchema.safeParse(
//             req.body,
//         );

//         if (!validation.success) {
//             res.status(400).json({
//                 success: false,
//                 message: "Invalid donation request status.",
//                 errors: validation.error.flatten(),
//             });
//             return;
//         }

//         const collection = getMongoDatabase().collection("donationRequest");
//         const objectId = parsedRequest.objectId;

//         const result = await collection.updateOne(
//             { _id: objectId },
//             {
//                 $set: {
//                     status: validation.data.status,
//                     updatedAt: new Date(),
//                 },
//             },
//         );

//         if (result.matchedCount === 0) {
//             res.status(404).json({
//                 success: false,
//                 message: "Donation request not found.",
//             });
//             return;
//         }

//         const updatedRequest = await collection.findOne({
//             _id: objectId,
//         });

//         if (!updatedRequest) {
//             res.status(404).json({
//                 success: false,
//                 message: "Donation request not found.",
//             });
//             return;
//         }

//         const { _id, ...requestData } = updatedRequest;

//         res.status(200).json({
//             success: true,
//             message: "Donation request status updated successfully.",
//             donationRequest: {
//                 id: _id.toString(),
//                 ...requestData,
//             },
//         });
//     } catch (error) {
//         next(error);
//     }
// };

// Donor: accept a pending donation request
export const acceptDonationRequest: RequestHandler = async (
    req,
    res,
    next,
) => {
    const currentUser = res.locals.currentUser;

    if (!currentUser) {
        res.status(401).json({
            success: false,
            message: "Authentication required.",
        });
        return;
    }

    if (currentUser.role !== "donor") {
        res.status(403).json({
            success: false,
            message: "Only donors can accept donation requests.",
        });
        return;
    }

    const parsedRequest = parseObjectIdParam(req.params.id);

    if (!parsedRequest) {
        res.status(400).json({
            success: false,
            message: "Invalid donation request ID.",
        });
        return;
    }

    const session = getMongoClient().startSession();
    const database = getMongoDatabase();
    const users = database.collection("user");
    const requests = database.collection("donationRequest");

    const donorId = new ObjectId(currentUser.id);
    const requestId = parsedRequest.objectId;
    const now = new Date();

    const txState: { outcome: AcceptOutcome } = { outcome: "accepted" };

    try {
        try {
            await session.withTransaction(async () => {
                const donor = await users.findOne(
                    { _id: donorId },
                    { session },
                );

                if (!donor) {
                    txState.outcome = "not-found";
                    return;
                }

                if (donor.activeDonationRequestId != null) {
                    txState.outcome = "active-donation";
                    return;
                }

                if (donor.lastDonationAt instanceof Date) {
                    const eligibleDate = addThreeCalendarMonths(
                        donor.lastDonationAt,
                    );

                    if (now < eligibleDate) {
                        txState.outcome = "not-eligible";
                        return;
                    }
                }

                const request = await requests.findOne(
                    {
                        _id: requestId,
                        status: "pending",
                    },
                    { session },
                );

                if (!request) {
                    const existingRequest = await requests.findOne(
                        { _id: requestId },
                        { session },
                    );

                    txState.outcome = existingRequest
                        ? "not-pending"
                        : "not-found";

                    return;
                }

                const reservation = await users.updateOne(
                    {
                        _id: donorId,
                        activeDonationRequestId: { $in: [null] },
                    },
                    {
                        $set: {
                            activeDonationRequestId: requestId,
                            updatedAt: now,
                        },
                    },
                    { session },
                );

                if (reservation.matchedCount === 0) {
                    throw new Error("DONOR_RESERVATION_CONFLICT");
                }

                const assignment = await requests.updateOne(
                    {
                        _id: requestId,
                        status: "pending",
                    },
                    {
                        $set: {
                            status: "accepted",
                            acceptedBy: currentUser.id,
                            acceptedAt: now,
                            updatedAt: now,
                        },
                    },
                    { session },
                );

                if (assignment.matchedCount === 0) {
                    throw new Error("REQUEST_CLAIM_CONFLICT");
                }

                txState.outcome = "accepted";
            });
        } catch (error) {
            if (
                error instanceof Error &&
                error.message === "DONOR_RESERVATION_CONFLICT"
            ) {
                txState.outcome = "reservation-conflict";
            } else if (
                error instanceof Error &&
                error.message === "REQUEST_CLAIM_CONFLICT"
            ) {
                txState.outcome = "not-pending";
            } else {
                throw error;
            }
        }

        switch (txState.outcome) {
            case "not-found":
                res.status(404).json({
                    success: false,
                    message: "Donation request or donor account not found.",
                });
                return;

            case "not-pending":
                res.status(409).json({
                    success: false,
                    message: "This donation request is no longer available.",
                });
                return;

            case "not-eligible":
                res.status(403).json({
                    success: false,
                    message: "You must wait three calendar months after your last completed donation before accepting another request.",
                });
                return;

            case "active-donation":
                res.status(409).json({
                    success: false,
                    message: "You already have an active accepted donation request.",
                });
                return;

            case "reservation-conflict":
                res.status(409).json({
                    success: false,
                    message: "Your donation reservation could not be secured. Please try again.",
                });
                return;

            case "accepted":
                break;
        }

        const acceptedRequest = await requests.findOne({
            _id: requestId,
        });

        if (!acceptedRequest) {
            res.status(404).json({
                success: false,
                message: "Accepted donation request could not be retrieved.",
            });
            return;
        }

        const { _id, ...requestData } = acceptedRequest;

        res.status(200).json({
            success: true,
            message: "Donation request accepted successfully.",
            donationRequest: {
                id: _id.toString(),
                ...requestData,
            },
        });
    } catch (error) {
        next(error);
    } finally {
        await session.endSession();
    }
};


// Donor: complete an accepted donation request
export const completeDonationRequest: RequestHandler = async (
    req,
    res,
    next,
) => {
    const currentUser = res.locals.currentUser;

    if (!currentUser) {
        res.status(401).json({
            success: false,
            message: "Authentication required.",
        });
        return;
    }

    if (currentUser.role !== "donor") {
        res.status(403).json({
            success: false,
            message: "Only donors can complete donation requests.",
        });
        return;
    }

    const parsedRequest = parseObjectIdParam(req.params.id);

    if (!parsedRequest) {
        res.status(400).json({
            success: false,
            message: "Invalid donation request ID.",
        });
        return;
    }

    const session = getMongoClient().startSession();
    const database = getMongoDatabase();
    const users = database.collection("user");
    const requests = database.collection("donationRequest");

    const donorId = new ObjectId(currentUser.id);
    const requestId = parsedRequest.objectId;
    const now = new Date();

    const txState: { outcome: CompleteOutcome } = {
        outcome: "completed",
    };

    try {
        await session.withTransaction(async () => {
            const request = await requests.findOne(
                {
                    _id: requestId,
                },
                { session },
            );

            if (!request) {
                txState.outcome = "not-found";
                return;
            }

            if (request.acceptedBy !== currentUser.id) {
                txState.outcome = "not-assigned";
                return;
            }

            if (request.status !== "accepted") {
                txState.outcome = "not-active";
                return;
            }

            const assignment = await requests.updateOne(
                {
                    _id: requestId,
                    status: "accepted",
                    acceptedBy: currentUser.id,
                },
                {
                    $set: {
                        status: "completed",
                        completedAt: now,
                        updatedAt: now,
                    },
                },
                { session },
            );

            if (assignment.matchedCount === 0) {
                txState.outcome = "not-active";
                return;
            }

            const donorUpdate = await users.updateOne(
                {
                    _id: donorId,
                    activeDonationRequestId: requestId,
                },
                {
                    $set: {
                        lastDonationAt: now,
                        updatedAt: now,
                    },
                    $unset: {
                        activeDonationRequestId: "",
                    },
                },
                { session },
            );

            if (donorUpdate.matchedCount === 0) {
                throw new Error("DONOR_RESERVATION_CONFLICT");
            }

            txState.outcome = "completed";
        });

        switch (txState.outcome) {
            case "not-found":
                res.status(404).json({
                    success: false,
                    message: "Donation request not found.",
                });
                return;

            case "not-assigned":
                res.status(403).json({
                    success: false,
                    message: "Only the donor assigned to this request can complete it.",
                });
                return;

            case "not-active":
                res.status(409).json({
                    success: false,
                    message: "Only an accepted donation request can be completed.",
                });
                return;

            // case "reservation-conflict":
            //     res.status(409).json({
            //         success: false,
            //         message: "The donor's active donation reservation could not be verified.",
            //     });
            //     return;

            case "completed":
                break;
        }

        const completedRequest = await requests.findOne({
            _id: requestId,
        });

        if (!completedRequest) {
            res.status(404).json({
                success: false,
                message: "Completed donation request could not be retrieved.",
            });
            return;
        }

        const { _id, ...requestData } = completedRequest;

        res.status(200).json({
            success: true,
            message: "Donation request completed successfully.",
            donationRequest: {
                id: _id.toString(),
                ...requestData,
            },
        });
    } catch (error) {
        if (
            error instanceof Error &&
            error.message === "DONOR_RESERVATION_CONFLICT"
        ) {
            res.status(409).json({
                success: false,
                message: "The donor's active donation reservation could not be verified.",
            });
            return;
        }

        next(error);
    } finally {
        await session.endSession();
    }
};


// Requester or admin: cancel a donation request
export const cancelDonationRequest: RequestHandler = async (
    req,
    res,
    next,
) => {
    const currentUser = res.locals.currentUser;

    if (!currentUser) {
        res.status(401).json({
            success: false,
            message: "Authentication required.",
        });
        return;
    }

    const parsedRequest = parseObjectIdParam(req.params.id);

    if (!parsedRequest) {
        res.status(400).json({
            success: false,
            message: "Invalid donation request ID.",
        });
        return;
    }

    const session = getMongoClient().startSession();
    const database = getMongoDatabase();
    const users = database.collection("user");
    const requests = database.collection("donationRequest");

    const requestId = parsedRequest.objectId;
    const now = new Date();

    const txState: { outcome: CancelOutcome } = {
        outcome: "cancelled",
    };

    try {
        try {
            await session.withTransaction(async () => {
                const request = await requests.findOne(
                    { _id: requestId },
                    { session },
                );

                if (!request) {
                    txState.outcome = "not-found";
                    return;
                }

                const isAdmin = currentUser.role === "admin";
                const isRequester =
                    request.createdBy === currentUser.id;

                if (!isAdmin && !isRequester) {
                    txState.outcome = "forbidden";
                    return;
                }

                if (
                    request.status !== "pending" &&
                    request.status !== "accepted"
                ) {
                    txState.outcome = "not-cancellable";
                    return;
                }

                const cancellation = await requests.updateOne(
                    {
                        _id: requestId,
                        status: request.status,
                    },
                    {
                        $set: {
                            status: "cancelled",
                            cancelledAt: now,
                            updatedAt: now,
                        },
                    },
                    { session },
                );

                if (cancellation.matchedCount === 0) {
                    txState.outcome = "not-cancellable";
                    return;
                }

                if (request.status === "accepted") {
                    if (
                        typeof request.acceptedBy !== "string" ||
                        !OBJECT_ID_HEX_REGEX.test(request.acceptedBy)
                    ) {
                        throw new Error(
                            "DONOR_RESERVATION_CONFLICT",
                        );
                    }

                    const donorUpdate = await users.updateOne(
                        {
                            _id: new ObjectId(request.acceptedBy),
                            activeDonationRequestId: requestId,
                        },
                        {
                            $unset: {
                                activeDonationRequestId: "",
                            },
                            $set: {
                                updatedAt: now,
                            },
                        },
                        { session },
                    );

                    if (donorUpdate.matchedCount === 0) {
                        throw new Error(
                            "DONOR_RESERVATION_CONFLICT",
                        );
                    }
                }

                txState.outcome = "cancelled";
            });
        } catch (error) {
            if (
                error instanceof Error &&
                error.message === "DONOR_RESERVATION_CONFLICT"
            ) {
                txState.outcome = "reservation-conflict";
            } else {
                throw error;
            }
        }

        switch (txState.outcome) {
            case "not-found":
                res.status(404).json({
                    success: false,
                    message: "Donation request not found.",
                });
                return;

            case "forbidden":
                res.status(403).json({
                    success: false,
                    message: "You can only cancel your own donation requests.",
                });
                return;

            case "not-cancellable":
                res.status(409).json({
                    success: false,
                    message: "Only pending or accepted donation requests can be cancelled.",
                });
                return;

            case "reservation-conflict":
                res.status(409).json({
                    success: false,
                    message: "The assigned donor's active reservation could not be verified. No changes were saved.",
                });
                return;

            case "cancelled":
                break;
        }

        const cancelledRequest = await requests.findOne({
            _id: requestId,
        });

        if (!cancelledRequest) {
            res.status(404).json({
                success: false,
                message: "Cancelled donation request could not be retrieved.",
            });
            return;
        }

        const { _id, ...requestData } = cancelledRequest;

        res.status(200).json({
            success: true,
            message: "Donation request cancelled successfully.",
            donationRequest: {
                id: _id.toString(),
                ...requestData,
            },
        });
    } catch (error) {
        next(error);
    } finally {
        await session.endSession();
    }
};