const express = require("express");
const router = express.Router();
const authMiddleware = require("../utils/decode.token");
const ojtHeadController = require("../controllers/ojt-head.controller");
const parser = require("../middlewares/upload");

// Register OJT Head (admin only)
router.post("/register", ojtHeadController.registerOJTHead);

// Profile routes
router.get("/profile", authMiddleware, ojtHeadController.getProfile);
router.put("/profile", authMiddleware, ojtHeadController.updateProfile);
router.put(
	"/change-password",
	authMiddleware,
	ojtHeadController.changePassword
);

// Get dashboard statistics (OJT Head view)
router.get(
	"/dashboard/stats",
	authMiddleware,
	ojtHeadController.getDashboardStats
);

// Get filter options for dashboard (academic years and semestrals)
router.get(
	"/dashboard/filter-options",
	authMiddleware,
	ojtHeadController.getFilterOptions
);

// Company Management (matching Super Admin design)
router.get("/companies", authMiddleware, ojtHeadController.getCompanies);
router.post(
	"/companies",
	authMiddleware,
	parser.single("moa_file"),
	require("../controllers/employer.controller").create
);
router.get(
	"/companies/:id",
	authMiddleware,
	ojtHeadController.getCompanyDetails
);
router.put(
	"/companies/:id/toggle-status",
	authMiddleware,
	ojtHeadController.toggleCompanyStatus
);
router.post(
	"/companies/:employer_id/renew-moa",
	authMiddleware,
	parser.single("moa_file"),
	ojtHeadController.renewMOA
);

module.exports = router;
