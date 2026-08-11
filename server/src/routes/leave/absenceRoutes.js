import express from "express";
import {
  approveAbsence,
  createAbsence,
  deleteAbsence,
  getAbsence,
  getAbsenceDashboard,
  getAbsences,
  getHolidayCalendar,
  getLeaveBalances,
  getLeaveReports,
  rejectAbsence,
  returnAbsence,
  updateAbsence
} from "../../controllers/leave/absenceController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/dashboard", getAbsenceDashboard);
router.get("/", getAbsences);
router.get("/leave-balances", getLeaveBalances);
router.get("/holiday-calendar", getHolidayCalendar);
router.get("/reports/leave", getLeaveReports);
router.get("/:id", getAbsence);
router.post("/", createAbsence);
router.put("/:id", updateAbsence);
router.delete("/:id", deleteAbsence);
router.post("/:id/approve", approveAbsence);
router.post("/:id/reject", rejectAbsence);
router.post("/:id/return", returnAbsence);

export default router;
