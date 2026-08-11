import express from "express";
import { body } from "express-validator";
import {
  createTimesheet,
  deleteTimesheet,
  getTimesheets,
  submitTimesheet,
  updateTimesheet,
  updateTimesheetStatus
} from "../../controllers/ess/timesheetController.js";
import { authorize, protect } from "../../middleware/authMiddleware.js";
import { validate } from "../../middleware/validate.js";

const router = express.Router();

const timesheetValidation = [
  body("date").isISO8601().withMessage("Date is required"),
  body("project").trim().notEmpty().withMessage("Project is required"),
  body("task").trim().notEmpty().withMessage("Task is required"),
  body("checkInTime").trim().notEmpty().withMessage("Check-in time is required"),
  body("checkOutTime").trim().notEmpty().withMessage("Check-out time is required"),
  body("totalHours").isFloat({ min: 0, max: 24 }).withMessage("Total hours cannot exceed 24"),
  body("overtime").optional().isFloat({ min: 0, max: 24 }).withMessage("Overtime cannot exceed 24"),
  body("status").optional().isIn(["draft", "submitted", "approved", "rejected"]).withMessage("Timesheet status is invalid")
];

router.use(protect);
router.get("/", getTimesheets);
router.post("/", timesheetValidation, validate, createTimesheet);
router.put("/:id", timesheetValidation, validate, updateTimesheet);
router.delete("/:id", deleteTimesheet);
router.patch("/:id/submit", submitTimesheet);
router.patch(
  "/:id/status",
  authorize("admin", "hr", "manager"),
  [body("status").isIn(["approved", "rejected"]).withMessage("Status must be approved or rejected")],
  validate,
  updateTimesheetStatus
);

export default router;
