import { Router } from "express";

import { ApiError } from "../../utils/ApiError.js";
import { districts, findDistrict } from "./locations.data.js";

const router = Router();

router.get("/districts", (_req, res) => {
    res.json({
        success: true,
        message: "Districts retrieved successfully.",
        districts: districts.map(({ name, bnName }) => ({ name, bnName })),
    });
});

router.get("/districts/:district/upazilas", (req, res) => {
    const district = findDistrict(String(req.params.district));

    if (!district) {
        throw new ApiError(404, "District not found.");
    }

    res.json({
        success: true,
        message: "Upazilas retrieved successfully.",
        upazilas: district.upazilas,
    });
});

export default router;
