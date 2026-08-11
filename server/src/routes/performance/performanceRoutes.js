import express from "express";
import {
  addPerformanceGoal,
  createEmployeePerformance,
  exportEmployeePerformance,
  getEmployeePerformanceById,
  getEmployeePerformanceDashboard,
  getEmployeePerformances,
  submitManagerFeedback,
  submitSelfReview,
  updateEmployeePerformance,
  updatePerformanceRating,
} from "../../controllers/performance/employeePerformanceController.js";
import {
  addKpiComment,
  completeKpi,
  createKpi,
  deleteKpi,
  exportKpis,
  getKpiById,
  getKpiDashboard,
  getKpis,
  updateKpi,
  updateKpiProgress,
} from "../../controllers/performance/kpiTrackingController.js";
import {
  acknowledgeManagerFeedback,
  createManagerFeedback,
  deleteManagerFeedback,
  exportManagerFeedback,
  getManagerFeedbackById,
  getManagerFeedbackDashboard,
  getManagerFeedbackRows,
  hrReviewManagerFeedback,
  submitManagerFeedback as submitFeedbackToHr,
  updateManagerFeedback,
} from "../../controllers/performance/managerFeedbackController.js";
import {
  approveReviewRating,
  exportReviewRatings,
  getReviewRatingById,
  getReviewRatingDashboard,
  getReviewRatings,
  reopenReviewRating,
  startReviewRating,
  submitFinalRating,
  submitReviewManagerReview,
  submitReviewSelfReview,
} from "../../controllers/performance/reviewRatingController.js";
import {
  approveAppraisal,
  exportAppraisals,
  generateAppraisal,
  getAppraisalById,
  getAppraisalDashboard,
  getAppraisalPdf,
  getAppraisals,
  rejectAppraisal,
  updateAppraisal,
} from "../../controllers/performance/appraisalReportController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/employee-performance/dashboard", getEmployeePerformanceDashboard);
router.get("/employee-performance", getEmployeePerformances);
router.get("/employee-performance/:id", getEmployeePerformanceById);
router.post("/employee-performance", createEmployeePerformance);
router.put("/employee-performance/:id", updateEmployeePerformance);
router.post("/employee-performance/:id/goals", addPerformanceGoal);
router.post("/employee-performance/:id/self-review", submitSelfReview);
router.post("/employee-performance/:id/manager-feedback", submitManagerFeedback);
router.post("/employee-performance/:id/rating", updatePerformanceRating);
router.post("/employee-performance/export", exportEmployeePerformance);
router.get("/kpi-tracking/dashboard", getKpiDashboard);
router.get("/kpi-tracking", getKpis);
router.get("/kpi-tracking/:id", getKpiById);
router.post("/kpi-tracking", createKpi);
router.put("/kpi-tracking/:id", updateKpi);
router.delete("/kpi-tracking/:id", deleteKpi);
router.post("/kpi-tracking/:id/progress", updateKpiProgress);
router.post("/kpi-tracking/:id/comment", addKpiComment);
router.post("/kpi-tracking/:id/complete", completeKpi);
router.post("/kpi-tracking/export", exportKpis);
router.get("/manager-feedback/dashboard", getManagerFeedbackDashboard);
router.get("/manager-feedback", getManagerFeedbackRows);
router.get("/manager-feedback/:id", getManagerFeedbackById);
router.post("/manager-feedback", createManagerFeedback);
router.put("/manager-feedback/:id", updateManagerFeedback);
router.delete("/manager-feedback/:id", deleteManagerFeedback);
router.post("/manager-feedback/:id/submit", submitFeedbackToHr);
router.post("/manager-feedback/:id/hr-review", hrReviewManagerFeedback);
router.post("/manager-feedback/:id/acknowledge", acknowledgeManagerFeedback);
router.post("/manager-feedback/export", exportManagerFeedback);
router.get("/review-rating/dashboard", getReviewRatingDashboard);
router.get("/review-rating", getReviewRatings);
router.get("/review-rating/:id", getReviewRatingById);
router.post("/review-rating/start", startReviewRating);
router.post("/review-rating/:id/self-review", submitReviewSelfReview);
router.post("/review-rating/:id/manager-review", submitReviewManagerReview);
router.post("/review-rating/:id/final-rating", submitFinalRating);
router.post("/review-rating/:id/approve", approveReviewRating);
router.post("/review-rating/:id/reopen", reopenReviewRating);
router.post("/review-rating/export", exportReviewRatings);
router.get("/appraisal-report/dashboard", getAppraisalDashboard);
router.get("/appraisal-report", getAppraisals);
router.get("/appraisal-report/:id", getAppraisalById);
router.post("/appraisal-report/generate", generateAppraisal);
router.put("/appraisal-report/:id", updateAppraisal);
router.post("/appraisal-report/:id/approve", approveAppraisal);
router.post("/appraisal-report/:id/reject", rejectAppraisal);
router.get("/appraisal-report/:id/pdf", getAppraisalPdf);
router.post("/appraisal-report/export", exportAppraisals);

export default router;
