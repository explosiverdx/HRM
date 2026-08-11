import express from "express";
import { body } from "express-validator";
import { createEmployee, deleteEmployee, getDashboardStats, getEmployee, getEmployees, updateEmployee } from "../../controllers/core/employeeController.js";
import {
  createProfileUpdateRequest,
  getEmployeeProfile,
  getMyProfile,
  getProfileHistory,
  reviewProfileUpdateRequest,
  updateEmployeeProfile,
  uploadEmployeeDocument,
  uploadProfilePhoto,
} from "../../controllers/core/employeeProfileController.js";
import { authorize, protect } from "../../middleware/authMiddleware.js";
import { validate } from "../../middleware/validate.js";

const router = express.Router();

const employeeValidators = [
  body("employeeId").trim().notEmpty().withMessage("Employee ID is required"),
  body("firstName").trim().notEmpty().withMessage("First name is required"),
  body("lastName").trim().notEmpty().withMessage("Last name is required"),
  body("email").isEmail().withMessage("Valid email is required"),
  body("phone").trim().notEmpty().withMessage("Phone is required"),
  body("department").trim().notEmpty().withMessage("Department is required"),
  body("designation").trim().notEmpty().withMessage("Designation is required"),
  body("joiningDate").isISO8601().withMessage("Joining date is required"),
  body("salary").optional().isNumeric().withMessage("Salary must be numeric")
];

router.use(protect);
router.get("/stats/dashboard", authorize("admin", "hr"), getDashboardStats);
router.get("/my-profile", getMyProfile);
router.get("/:id/profile", getEmployeeProfile);
router.put("/:id/profile", updateEmployeeProfile);
router.post("/:id/profile-photo", uploadProfilePhoto);
router.post("/:id/documents", uploadEmployeeDocument);
router.post("/:id/profile-update-request", createProfileUpdateRequest);
router.patch("/:id/profile-update-request/:requestId/status", reviewProfileUpdateRequest);
router.get("/:id/profile-history", getProfileHistory);
router.route("/").get(getEmployees).post(authorize("admin", "hr"), employeeValidators, validate, createEmployee);
router.route("/:id").get(getEmployee).put(authorize("admin", "hr"), updateEmployee).delete(authorize("admin"), deleteEmployee);

export default router;
