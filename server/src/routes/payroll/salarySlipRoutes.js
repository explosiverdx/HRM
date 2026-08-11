import express from "express";
import {
  approveSalarySlip,
  downloadSalarySlip,
  emailSalarySlip,
  generateSalarySlip,
  getAllSalarySlips,
  getEmployeeSalarySlips,
  getMySalaryHistory,
  getMySalarySlip,
  getMySalarySlipById,
  getSalaryDashboard,
  releaseSalarySlip,
  updateSalarySlip,
} from "../../controllers/payroll/salarySlipController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/my", getMySalarySlip);
router.get("/my/history", getMySalaryHistory);
router.get("/my/download/:id", downloadSalarySlip);
router.get("/my/:id", getMySalarySlipById);
router.post("/my/email/:id", emailSalarySlip);
router.get("/dashboard", getSalaryDashboard);
router.get("/", getAllSalarySlips);
router.get("/:employeeId", getEmployeeSalarySlips);
router.post("/generate", generateSalarySlip);
router.put("/:id", updateSalarySlip);
router.post("/:id/approve", approveSalarySlip);
router.post("/:id/release", releaseSalarySlip);

export default router;
