import express from "express";
import {
  exportEmployeeReport,
  generateEmployeeReport,
  getEmployeeReport,
  getEmployeeReports,
  getEmployeeReportsDashboard,
  getReportCategories,
  getReportSchedules
} from "../../controllers/reports/employeeReportController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/dashboard", getEmployeeReportsDashboard);
router.get("/categories", getReportCategories);
router.get("/schedules", getReportSchedules);
router.get("/", getEmployeeReports);
router.get("/:id", getEmployeeReport);
router.post("/generate", generateEmployeeReport);
router.post("/export", exportEmployeeReport);

export default router;
