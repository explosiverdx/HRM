import express from "express";
import { body } from "express-validator";
import {
  addLeaveAttachment,
  addLeaveComment,
  applyLeave,
  cancelLeave,
  exportLeave,
  getLeaveHistory,
  getLeaveStatusDashboard,
  getUpcomingLeaves,
  getLeaveById,
  getLeaveCalendar,
  getLeaves,
  getMyBalance,
  getMyRequests,
  updateLeave,
  updateLeaveStatus,
} from "../../controllers/leave/leaveController.js";
import { authorize, protect } from "../../middleware/authMiddleware.js";
import { validate } from "../../middleware/validate.js";

const router = express.Router();

const leaveValidators = [
  body("leaveType").trim().notEmpty().withMessage("Leave type is required"),
  body("startDate").isISO8601().withMessage("Start date is required"),
  body("endDate").isISO8601().withMessage("End date is required"),
  body("reason").trim().notEmpty().withMessage("Reason is required"),
];

router.use(protect);
router.get("/my-balance", getMyBalance);
router.get("/my-requests", getMyRequests);
router.get("/status/dashboard", getLeaveStatusDashboard);
router.get("/status", getMyRequests);
router.get("/status/:id", getLeaveById);
router.get("/balance", getMyBalance);
router.get("/history", getLeaveHistory);
router.get("/upcoming", getUpcomingLeaves);
router.get("/calendar", getLeaveCalendar);
router.post("/export", exportLeave);
router.post("/status/export", exportLeave);
router.post("/apply", leaveValidators, validate, applyLeave);
router.get("/", getLeaves);
router.post("/", leaveValidators, validate, applyLeave);
router.get("/:id", getLeaveById);
router.put("/:id", leaveValidators, validate, updateLeave);
router.post("/:id/cancel", cancelLeave);
router.post("/status/:id/cancel", cancelLeave);
router.post("/:id/comment", [body("message").trim().notEmpty().withMessage("Comment is required")], validate, addLeaveComment);
router.post("/:id/attachment", [body("fileName").trim().notEmpty().withMessage("File name is required")], validate, addLeaveAttachment);
router.patch("/:id/status", authorize("admin", "hr", "manager"), [body("status").isIn(["Approved", "Rejected", "Returned"]).withMessage("Status is invalid")], validate, updateLeaveStatus);

export default router;
