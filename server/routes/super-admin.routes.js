const express = require("express");
const router = express.Router();
const authMiddleware = require("../utils/decode.token");
const superAdminController = require("../controllers/super-admin.controller");

// Register Super Admin (requires x-api-key header)
router.post("/register", superAdminController.register);

// Get current Super Admin profile (requires auth)
router.get("/profile", authMiddleware, superAdminController.getProfile);

// Update Super Admin profile (requires auth)
router.put("/profile", authMiddleware, superAdminController.updateProfile);

// Change Super Admin password (requires auth)
router.put("/change-password", authMiddleware, superAdminController.changePassword);

// ==================== SCHOOL MANAGEMENT ROUTES ====================

// Departments
router.get("/departments", authMiddleware, superAdminController.getDepartments);
router.post("/departments", authMiddleware, superAdminController.createDepartment);
router.put("/departments/:id", authMiddleware, superAdminController.updateDepartment);
router.delete("/departments/:id", authMiddleware, superAdminController.deleteDepartment);

// Programs
router.get("/programs", authMiddleware, superAdminController.getPrograms);
router.post("/programs", authMiddleware, superAdminController.createProgram);
router.put("/programs/:id", authMiddleware, superAdminController.updateProgram);
router.delete("/programs/:id", authMiddleware, superAdminController.deleteProgram);

// Majors
router.get("/majors", authMiddleware, superAdminController.getMajors);
router.post("/majors", authMiddleware, superAdminController.createMajor);
router.put("/majors/:id", authMiddleware, superAdminController.updateMajor);
router.delete("/majors/:id", authMiddleware, superAdminController.deleteMajor);

// Sections
router.get("/sections", authMiddleware, superAdminController.getSections);
router.post("/sections", authMiddleware, superAdminController.createSection);
router.put("/sections/:id", authMiddleware, superAdminController.updateSection);
router.delete("/sections/:id", authMiddleware, superAdminController.deleteSection);

// ==================== OJT HEAD MANAGEMENT ROUTES ====================
router.get("/ojt-head", authMiddleware, superAdminController.getOJTHead);
router.get("/ojt-heads", authMiddleware, superAdminController.getAllOJTHeads);
router.post("/ojt-head", authMiddleware, superAdminController.createOJTHead);
router.put("/ojt-head/:id", authMiddleware, superAdminController.updateOJTHead);
router.put("/ojt-head/:id/reactivate", authMiddleware, superAdminController.reactivateOJTHead);
router.put("/ojt-head/:id/disable", authMiddleware, superAdminController.disableOJTHead);
router.post("/ojt-head/:id/reset-password", authMiddleware, superAdminController.resetOJTHeadPassword);

// ==================== OJT COORDINATOR MANAGEMENT ROUTES ====================
router.get("/ojt-coordinators", authMiddleware, superAdminController.getAllOJTCoordinators);
router.post("/ojt-coordinators", authMiddleware, superAdminController.createOJTCoordinator);
router.put("/ojt-coordinators/:id", authMiddleware, superAdminController.updateOJTCoordinator);
router.put("/ojt-coordinators/:id/toggle-status", authMiddleware, superAdminController.toggleOJTCoordinatorStatus);
router.post("/ojt-coordinators/:id/reset-password", authMiddleware, superAdminController.resetOJTCoordinatorPassword);

// ==================== STUDENT TRAINEE MANAGEMENT ROUTES ====================
router.get("/student-trainees", authMiddleware, superAdminController.getAllStudentTrainees);
router.put("/student-trainees/:id/toggle-status", authMiddleware, superAdminController.toggleStudentTraineeStatus);
router.post("/student-trainees/:id/reset-password", authMiddleware, superAdminController.resetStudentTraineePassword);

// ==================== EMPLOYER (COMPANY) MANAGEMENT ROUTES ====================
router.get("/employers", authMiddleware, superAdminController.getAllEmployers);
router.put("/employers/:id/toggle-status", authMiddleware, superAdminController.toggleEmployerStatus);
router.post("/employers/:id/reset-password", authMiddleware, superAdminController.resetEmployerPassword);

// ==================== JOB PLACEMENT HEAD MANAGEMENT ROUTES ====================
router.get("/job-placement-heads", authMiddleware, superAdminController.getAllJobPlacementHeads);
router.put("/job-placement-heads/:id/toggle-status", authMiddleware, superAdminController.toggleJobPlacementHeadStatus);
router.post("/job-placement-heads/:id/reset-password", authMiddleware, superAdminController.resetJobPlacementHeadPassword);

// ==================== ALUMNI MANAGEMENT ROUTES ====================
router.get("/alumni", authMiddleware, superAdminController.getAllAlumni);
router.put("/alumni/:id/toggle-status", authMiddleware, superAdminController.toggleAlumniStatus);
router.post("/alumni/:id/reset-password", authMiddleware, superAdminController.resetAlumniPassword);

module.exports = router;

