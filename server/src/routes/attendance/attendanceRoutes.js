import express from "express";
import { body } from "express-validator";
import {
  cancelCorrection,
  checkIn,
  checkOut,
  approveBreakCorrection,
  approveLateHalfDayRecord,
  createBreakCorrection,
  createLateHalfDayCorrection,
  createCorrection,
  createOfficeLocation,
  createRadiusOverride,
  deleteOfficeLocation,
  endBreak,
  approveDailyAttendance,
  approveMonthlyAttendance,
  exportBreaks,
  exportAttendance,
  exportAttendanceGraph,
  exportDailyAttendance,
  exportLateHalfDayRecords,
  exportMonthlyAttendance,
  exportOfficeRadius,
  exportPresentAbsentRecords,
  exportRouteHistory,
  getBreakById,
  getBreakDashboard,
  getBreaks,
  getGPSDashboard,
  getGPSLogs,
  getGPSRecord,
  getGPSRecords,
  getGPSReport,
  getOfficeRadiusDashboard,
  getOfficeRadiusLogs,
  getOfficeRadiusRecord,
  getOfficeRadiusRecords,
  getPresentAbsentDashboard,
  getPresentAbsentRecord,
  getPresentAbsentRecords,
  getPresentAbsentReport,
  getRouteHistory,
  getRouteHistoryById,
  getRouteHistoryDashboard,
  getRoutePoints,
  getMyBreaks,
  getAttendance,
  getAttendanceGraph,
  getAttendanceGraphDashboard,
  getAttendanceGraphDepartment,
  getAttendanceGraphEmployee,
  getAttendanceGraphMonthly,
  getAttendanceGraphReport,
  getAttendanceGraphWeekly,
  getAttendanceHistory,
  getCheckInDashboard,
  getDailyAttendance,
  getDailyAttendanceDashboard,
  getDailyAttendanceRecord,
  getDailyCorrections,
  getLateHalfDayDashboard,
  getLateHalfDayRecord,
  getLateHalfDayRecords,
  getLiveAttendance,
  getMonthlyAttendance,
  getMonthlyAttendanceDashboard,
  getMonthlyAttendanceEmployee,
  getMyAttendance,
  getMyAttendanceCalendar,
  getMyAttendanceRecord,
  getMyAttendanceSummary,
  getMyCorrections,
  markAttendance,
  markDailyAbsent,
  markDailyPresent,
  markLateHalfDayHalfDay,
  markPresentAbsentAbsent,
  markPresentAbsentPresent,
  monthlyReport,
  startBreak,
  rejectBreakCorrection,
  rejectDailyAttendance,
  rejectLateHalfDayRecord,
  rejectMonthlyAttendance,
  rejectGPSRecord,
  rejectRoute,
  updateBreakCorrection,
  updateAttendanceRecord,
  updateDailyAttendance,
  updateLateHalfDayRecord,
  updateMonthlyAttendance,
  updateOfficeLocation,
  updatePresentAbsentRecord,
  updateCorrection,
  overrideGPSRecord,
  exportGPSRecords,
  validateOfficeRadius,
  verifyGPSRecord,
  verifyRoute,
  overrideRoute,
  generateMonthlyAttendance,
  removeLateMark
} from "../../controllers/attendance/attendanceController.js";
import { authorize, protect } from "../../middleware/authMiddleware.js";
import { validate } from "../../middleware/validate.js";

const router = express.Router();

router.use(protect);
router.get("/checkin", getCheckInDashboard);
router.post("/checkin", checkIn);
router.post("/checkout", checkOut);
router.get("/history", getAttendanceHistory);
router.get("/live", getLiveAttendance);
router.get("/dashboard", getCheckInDashboard);
router.get("/break/dashboard", getBreakDashboard);
router.get("/break/my", getMyBreaks);
router.get("/break", getBreaks);
router.post("/break/correction", [
  body("date").isISO8601().withMessage("Date is required"),
  body("correctionType").trim().notEmpty().withMessage("Correction type is required"),
  body("reason").trim().notEmpty().withMessage("Reason is required")
], validate, createBreakCorrection);
router.put("/break/correction/:id", updateBreakCorrection);
router.post("/break/correction/:id/approve", approveBreakCorrection);
router.post("/break/correction/:id/reject", rejectBreakCorrection);
router.post("/break/export", exportBreaks);
router.get("/break/:id", getBreakById);
router.get("/gps/dashboard", getGPSDashboard);
router.get("/gps/logs", getGPSLogs);
router.get("/gps/report", getGPSReport);
router.post("/gps/export", exportGPSRecords);
router.post("/gps/verify", verifyGPSRecord);
router.get("/gps", getGPSRecords);
router.get("/gps/:id", getGPSRecord);
router.post("/gps/:id/reject", rejectGPSRecord);
router.post("/gps/:id/override", overrideGPSRecord);
router.get("/office-radius/dashboard", getOfficeRadiusDashboard);
router.get("/office-radius/logs", getOfficeRadiusLogs);
router.post("/office-radius/export", exportOfficeRadius);
router.post("/office-radius/location", createOfficeLocation);
router.put("/office-radius/location/:id", updateOfficeLocation);
router.delete("/office-radius/location/:id", deleteOfficeLocation);
router.post("/office-radius/validate", validate, validateOfficeRadius);
router.post("/office-radius/override", createRadiusOverride);
router.get("/office-radius", getOfficeRadiusRecords);
router.get("/office-radius/:id", getOfficeRadiusRecord);
router.get("/route-history/dashboard", getRouteHistoryDashboard);
router.post("/route-history/export", exportRouteHistory);
router.get("/route-history", getRouteHistory);
router.get("/route-history/:id/points", getRoutePoints);
router.get("/route-history/:id", getRouteHistoryById);
router.post("/route-history/:id/verify", verifyRoute);
router.post("/route-history/:id/reject", rejectRoute);
router.post("/route-history/:id/override", overrideRoute);
router.get("/daily/dashboard", getDailyAttendanceDashboard);
router.get("/daily/corrections", getDailyCorrections);
router.post("/daily/export", exportDailyAttendance);
router.get("/daily", getDailyAttendance);
router.get("/daily/:id", getDailyAttendanceRecord);
router.put("/daily/:id", updateDailyAttendance);
router.post("/daily/:id/approve", approveDailyAttendance);
router.post("/daily/:id/reject", rejectDailyAttendance);
router.post("/daily/:id/mark-present", markDailyPresent);
router.post("/daily/:id/mark-absent", markDailyAbsent);
router.get("/monthly/dashboard", getMonthlyAttendanceDashboard);
router.post("/monthly/generate", generateMonthlyAttendance);
router.post("/monthly/export", exportMonthlyAttendance);
router.get("/monthly", getMonthlyAttendance);
router.get("/monthly/:employeeId/:month/:year", getMonthlyAttendanceEmployee);
router.get("/monthly/:employeeId", getMonthlyAttendanceEmployee);
router.put("/monthly/:id", updateMonthlyAttendance);
router.post("/monthly/:id/approve", approveMonthlyAttendance);
router.post("/monthly/:id/reject", rejectMonthlyAttendance);
router.get("/late-half-day/dashboard", getLateHalfDayDashboard);
router.post("/late-half-day/correction", createLateHalfDayCorrection);
router.post("/late-half-day/export", exportLateHalfDayRecords);
router.get("/late-half-day", getLateHalfDayRecords);
router.get("/late-half-day/:id", getLateHalfDayRecord);
router.put("/late-half-day/:id", updateLateHalfDayRecord);
router.post("/late-half-day/:id/approve", approveLateHalfDayRecord);
router.post("/late-half-day/:id/reject", rejectLateHalfDayRecord);
router.post("/late-half-day/:id/mark-half-day", markLateHalfDayHalfDay);
router.post("/late-half-day/:id/remove-late", removeLateMark);
router.get("/present-absent/dashboard", getPresentAbsentDashboard);
router.post("/present-absent/export", exportPresentAbsentRecords);
router.get("/present-absent/report", getPresentAbsentReport);
router.get("/present-absent", getPresentAbsentRecords);
router.get("/present-absent/:id", getPresentAbsentRecord);
router.put("/present-absent/:id", updatePresentAbsentRecord);
router.post("/present-absent/:id/mark-present", markPresentAbsentPresent);
router.post("/present-absent/:id/mark-absent", markPresentAbsentAbsent);
router.get("/graph/dashboard", getAttendanceGraphDashboard);
router.get("/graph/weekly", getAttendanceGraphWeekly);
router.get("/graph/monthly", getAttendanceGraphMonthly);
router.get("/graph/department", getAttendanceGraphDepartment);
router.get("/graph/report", getAttendanceGraphReport);
router.post("/graph/export", exportAttendanceGraph);
router.get("/graph/employee/:employeeId", getAttendanceGraphEmployee);
router.get("/graph", getAttendanceGraph);
router.get("/my", getMyAttendance);
router.get("/my/summary", getMyAttendanceSummary);
router.get("/my/calendar", getMyAttendanceCalendar);
router.get("/my/:id", getMyAttendanceRecord);
router.post("/check-in", checkIn);
router.post("/check-out", checkOut);
router.post("/break/start", startBreak);
router.post("/break/end", endBreak);
router.post("/correction", [
  body("date").isISO8601().withMessage("Date is required"),
  body("correctionType").trim().notEmpty().withMessage("Correction type is required"),
  body("reason").trim().notEmpty().withMessage("Reason is required")
], validate, createCorrection);
router.put("/correction/:id", updateCorrection);
router.post("/correction/:id/cancel", cancelCorrection);
router.get("/correction/my", getMyCorrections);
router.post("/export", exportAttendance);
router.put("/:id", updateAttendanceRecord);
router.get("/", getAttendance);
router.get("/report/monthly", monthlyReport);
router.post(
  "/",
  authorize("admin", "hr"),
  [
    body("employeeId").isInt().withMessage("Valid employee is required"),
    body("date").isISO8601().withMessage("Date is required"),
    body("status").isIn(["Present", "Absent", "Half Day", "Leave", "Late", "Work From Home"]).withMessage("Attendance status is invalid")
  ],
  validate,
  markAttendance
);

export default router;
