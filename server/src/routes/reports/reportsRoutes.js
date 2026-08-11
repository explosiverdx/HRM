import express from "express";
import {
  exportReportsEmployeeReport,
  generateReportsEmployeeReport,
  getReportsEmployeeReportById,
  getReportsEmployeeReportDashboard,
  getReportsEmployeeReportDownloadLog,
  getReportsEmployeeReports
} from "../../controllers/reports/reportsEmployeeReportController.js";
import {
  exportReportsAttendanceReport,
  generateReportsAttendanceReport,
  getReportsAttendanceReportById,
  getReportsAttendanceReportDashboard,
  getReportsAttendanceReportDownloadLog,
  getReportsAttendanceReports
} from "../../controllers/reports/reportsAttendanceReportController.js";
import {
  exportReportsLeaveReport,
  generateReportsLeaveReport,
  getReportsLeaveReportById,
  getReportsLeaveReportDashboard,
  getReportsLeaveReportDownloadLog,
  getReportsLeaveReports
} from "../../controllers/reports/reportsLeaveReportController.js";
import {
  exportReportsDepartmentWiseReport,
  generateReportsDepartmentWiseReport,
  getReportsDepartmentWiseReportById,
  getReportsDepartmentWiseReportDashboard,
  getReportsDepartmentWiseReportDownloadLog,
  getReportsDepartmentWiseReports
} from "../../controllers/reports/reportsDepartmentWiseReportController.js";
import {
  createExportCenterSchedule,
  deleteExportCenterSchedule,
  emailExportCenterReport,
  exportCenterExport,
  getExportCenterDashboard,
  getExportCenterHistory,
  getExportCenterTemplates,
  updateExportCenterSchedule
} from "../../controllers/reports/exportCenterController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/attendance-report/dashboard", getReportsAttendanceReportDashboard);
router.get("/attendance-report/download-log", getReportsAttendanceReportDownloadLog);
router.get("/attendance-report", getReportsAttendanceReports);
router.get("/attendance-report/:id", getReportsAttendanceReportById);
router.post("/attendance-report/generate", generateReportsAttendanceReport);
router.post("/attendance-report/export", exportReportsAttendanceReport);
router.get("/employee-report/dashboard", getReportsEmployeeReportDashboard);
router.get("/employee-report/download-log", getReportsEmployeeReportDownloadLog);
router.get("/employee-report", getReportsEmployeeReports);
router.get("/employee-report/:id", getReportsEmployeeReportById);
router.post("/employee-report/generate", generateReportsEmployeeReport);
router.post("/employee-report/export", exportReportsEmployeeReport);
router.get("/leave-report/dashboard", getReportsLeaveReportDashboard);
router.get("/leave-report/download-log", getReportsLeaveReportDownloadLog);
router.get("/leave-report", getReportsLeaveReports);
router.get("/leave-report/:id", getReportsLeaveReportById);
router.post("/leave-report/generate", generateReportsLeaveReport);
router.post("/leave-report/export", exportReportsLeaveReport);
router.get("/department-wise-report/dashboard", getReportsDepartmentWiseReportDashboard);
router.get("/department-wise-report/download-log", getReportsDepartmentWiseReportDownloadLog);
router.get("/department-wise-report", getReportsDepartmentWiseReports);
router.get("/department-wise-report/:id", getReportsDepartmentWiseReportById);
router.post("/department-wise-report/generate", generateReportsDepartmentWiseReport);
router.post("/department-wise-report/export", exportReportsDepartmentWiseReport);
router.get("/export-center/dashboard", getExportCenterDashboard);
router.get("/export-center/history", getExportCenterHistory);
router.post("/export-center/export", exportCenterExport);
router.post("/export-center/email", emailExportCenterReport);
router.post("/export-center/schedule", createExportCenterSchedule);
router.put("/export-center/schedule/:id", updateExportCenterSchedule);
router.delete("/export-center/schedule/:id", deleteExportCenterSchedule);
router.get("/export-center/templates", getExportCenterTemplates);

export default router;
