import express from "express";
import { body } from "express-validator";
import {
  approveBonusPayout,
  calculateBonusPayout,
  createBonusPayout,
  deleteBonusPayout,
  exportBonusPayouts,
  getBonusDashboard,
  getBonusPayoutById,
  getBonusPayouts,
  rejectBonusPayout,
  updateBonusPayout,
} from "../../controllers/payroll/bonusIncentiveController.js";
import {
  approveSalary,
  exportGenerateSalary,
  generatePayslips,
  generateSalary,
  getGenerateSalaryById,
  getGenerateSalaryDashboard,
  getGenerateSalaryRows,
  holdSalary,
  loadPayrollEmployees,
  recalculateSalary,
  recalculateSalaryById,
  releaseSalary,
  updateGenerateSalary,
} from "../../controllers/payroll/generateSalaryController.js";
import { createPayroll, getPayrolls, updatePayroll } from "../../controllers/payroll/payrollController.js";
import {
  emailPayrollReport,
  exportPayrollReport,
  generatePayrollReport,
  getPaidHistory,
  getPayrollReportById,
  getPayrollReportDashboard,
  getPayrollReportDownloadLog,
  getPayrollReports,
  getPendingPayouts,
} from "../../controllers/payroll/payrollReportController.js";
import {
  bulkDownloadPayslips,
  downloadPayslipPdf,
  emailPayslip,
  exportPayslipDownloads,
  getPayslipDownloadById,
  getPayslipDownloadDashboard,
  getPayslipDownloads,
  getPayslipHistory,
  regeneratePayslip,
} from "../../controllers/payroll/payslipDownloadController.js";
import {
  approveDeduction,
  calculateDeduction,
  createDeduction,
  deleteDeduction,
  exportDeductions,
  getDeductionById,
  getDeductions,
  getDeductionsDashboard,
  rejectDeduction,
  updateDeduction,
} from "../../controllers/payroll/payrollDeductionController.js";
import {
  approveSalaryStructure,
  createSalaryStructure,
  exportSalaryStructures,
  getSalaryStructureById,
  getSalaryStructureDashboard,
  getSalaryStructureHistory,
  getSalaryStructures,
  rejectSalaryStructure,
  reviseSalaryStructure,
  updateSalaryStructure,
} from "../../controllers/payroll/salaryStructureController.js";
import { authorize, protect } from "../../middleware/authMiddleware.js";
import { validate } from "../../middleware/validate.js";

const router = express.Router();

router.use(protect);
router.get("/generate-salary/dashboard", getGenerateSalaryDashboard);
router.get("/generate-salary", getGenerateSalaryRows);
router.post("/generate-salary/load-employees", loadPayrollEmployees);
router.post("/generate-salary", generateSalary);
router.post("/generate-salary/recalculate", recalculateSalary);
router.get("/generate-salary/:id", getGenerateSalaryById);
router.put("/generate-salary/:id", updateGenerateSalary);
router.post("/generate-salary/:id/hold", holdSalary);
router.post("/generate-salary/:id/release", releaseSalary);
router.post("/generate-salary/:id/approve", approveSalary);
router.post("/generate-salary/:id/recalculate", recalculateSalaryById);
router.post("/generate-salary/export", exportGenerateSalary);
router.post("/generate-salary/generate-payslips", generatePayslips);
router.get("/deductions/dashboard", getDeductionsDashboard);
router.get("/deductions", getDeductions);
router.get("/deductions/:id", getDeductionById);
router.post("/deductions", createDeduction);
router.put("/deductions/:id", updateDeduction);
router.delete("/deductions/:id", deleteDeduction);
router.post("/deductions/:id/approve", approveDeduction);
router.post("/deductions/:id/reject", rejectDeduction);
router.post("/deductions/calculate", calculateDeduction);
router.post("/deductions/export", exportDeductions);
router.get("/bonus-incentive/dashboard", getBonusDashboard);
router.get("/bonus-incentive", getBonusPayouts);
router.get("/bonus-incentive/:id", getBonusPayoutById);
router.post("/bonus-incentive", createBonusPayout);
router.put("/bonus-incentive/:id", updateBonusPayout);
router.delete("/bonus-incentive/:id", deleteBonusPayout);
router.post("/bonus-incentive/:id/approve", approveBonusPayout);
router.post("/bonus-incentive/:id/reject", rejectBonusPayout);
router.post("/bonus-incentive/calculate", calculateBonusPayout);
router.post("/bonus-incentive/export", exportBonusPayouts);
router.get("/payslip-download/dashboard", getPayslipDownloadDashboard);
router.get("/payslip-download", getPayslipDownloads);
router.get("/payslip-download/:id", getPayslipDownloadById);
router.get("/payslip-download/:id/pdf", downloadPayslipPdf);
router.post("/payslip-download/:id/email", emailPayslip);
router.post("/payslip-download/:id/regenerate", regeneratePayslip);
router.get("/payslip-download/:id/history", getPayslipHistory);
router.post("/payslip-download/bulk-download", bulkDownloadPayslips);
router.post("/payslip-download/export", exportPayslipDownloads);
router.get("/payroll-report/dashboard", getPayrollReportDashboard);
router.get("/payroll-report", getPayrollReports);
router.get("/payroll-report/pending-payouts", getPendingPayouts);
router.get("/payroll-report/paid-history", getPaidHistory);
router.post("/payroll-report/generate", generatePayrollReport);
router.post("/payroll-report/export", exportPayrollReport);
router.post("/payroll-report/email", emailPayrollReport);
router.get("/payroll-report/download-log", getPayrollReportDownloadLog);
router.get("/payroll-report/:id", getPayrollReportById);
router.get("/salary-structure/dashboard", getSalaryStructureDashboard);
router.get("/salary-structure", getSalaryStructures);
router.get("/salary-structure/:id", getSalaryStructureById);
router.post("/salary-structure", createSalaryStructure);
router.put("/salary-structure/:id", updateSalaryStructure);
router.post("/salary-structure/:id/approve", approveSalaryStructure);
router.post("/salary-structure/:id/reject", rejectSalaryStructure);
router.post("/salary-structure/:id/revise", reviseSalaryStructure);
router.get("/salary-structure/:id/history", getSalaryStructureHistory);
router.post("/salary-structure/export", exportSalaryStructures);
router.get("/", getPayrolls);
router.post(
  "/",
  authorize("admin", "hr"),
  [
    body("employeeId").optional().isInt().withMessage("Valid employee ID is required"), body("employee").optional().isInt(),
    body("month").trim().notEmpty().withMessage("Month is required"),
    body("basicSalary").isNumeric().withMessage("Basic salary must be numeric"),
    body("deductions").optional().isNumeric(),
    body("bonus").optional().isNumeric()
  ],
  validate,
  createPayroll
);
router.put("/:id", authorize("admin", "hr"), [body("status").optional().isIn(["pending", "paid"])], validate, updatePayroll);

export default router;
