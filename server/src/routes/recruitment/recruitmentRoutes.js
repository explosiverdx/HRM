import express from "express";
import {
  createCandidate,
  deleteCandidate,
  exportCandidates,
  getCandidateById,
  getCandidateDashboard,
  getCandidates,
  getResume,
  rejectCandidate,
  scheduleInterview,
  shortlistCandidate,
  updateCandidate,
  uploadResume,
} from "../../controllers/recruitment/candidateListController.js";
import {
  approveJobPost,
  closeJobPost,
  createJobPost,
  deleteJobPost,
  exportJobPosts,
  getJobPostById,
  getJobPostDashboard,
  getJobPosts,
  publishJobPost,
  rejectJobPost,
  submitJobPost,
  updateJobPost,
} from "../../controllers/recruitment/jobPostController.js";
import {
  addInterviewFeedback,
  cancelInterview,
  createInterviewSchedule,
  deleteInterviewSchedule,
  exportInterviewSchedule,
  getInterviewScheduleById,
  getInterviewScheduleDashboard,
  getInterviewSchedules,
  rescheduleInterview,
  sendInterviewInvite,
  updateInterviewSchedule,
} from "../../controllers/recruitment/interviewScheduleController.js";
import {
  addInterviewStatusFeedback,
  exportInterviewStatus,
  getInterviewStatusById,
  getInterviewStatusDashboard,
  getInterviewStatuses,
  holdInterviewCandidate,
  moveToNextRound,
  rejectInterviewCandidate,
  sendInterviewOffer,
  updateInterviewStatus,
} from "../../controllers/recruitment/interviewStatusController.js";
import {
  approveOfferLetter,
  createOfferLetter,
  deleteOfferLetter,
  exportOfferLetters,
  getOfferLetterById,
  getOfferLetterDashboard,
  getOfferLetterPdf,
  getOfferLetters,
  rejectOfferLetter,
  sendOfferLetter,
  updateOfferLetter,
  withdrawOfferLetter,
} from "../../controllers/recruitment/offerLetterController.js";
import {
  emailHiringReport,
  exportHiringReport,
  generateHiringReport,
  getHiringReportById,
  getHiringReportDashboard,
  getHiringReportDownloadLog,
  getHiringReports,
} from "../../controllers/recruitment/hiringReportController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/candidate-list/dashboard", getCandidateDashboard);
router.get("/candidate-list", getCandidates);
router.get("/candidate-list/:id", getCandidateById);
router.post("/candidate-list", createCandidate);
router.put("/candidate-list/:id", updateCandidate);
router.delete("/candidate-list/:id", deleteCandidate);
router.post("/candidate-list/:id/shortlist", shortlistCandidate);
router.post("/candidate-list/:id/reject", rejectCandidate);
router.post("/candidate-list/:id/schedule-interview", scheduleInterview);
router.post("/candidate-list/:id/upload-resume", uploadResume);
router.get("/candidate-list/:id/resume", getResume);
router.post("/candidate-list/export", exportCandidates);
router.get("/interview-schedule/dashboard", getInterviewScheduleDashboard);
router.get("/interview-schedule", getInterviewSchedules);
router.get("/interview-schedule/:id", getInterviewScheduleById);
router.post("/interview-schedule", createInterviewSchedule);
router.put("/interview-schedule/:id", updateInterviewSchedule);
router.delete("/interview-schedule/:id", deleteInterviewSchedule);
router.post("/interview-schedule/:id/reschedule", rescheduleInterview);
router.post("/interview-schedule/:id/cancel", cancelInterview);
router.post("/interview-schedule/:id/feedback", addInterviewFeedback);
router.post("/interview-schedule/:id/send-invite", sendInterviewInvite);
router.post("/interview-schedule/export", exportInterviewSchedule);
router.get("/interview-status/dashboard", getInterviewStatusDashboard);
router.get("/interview-status", getInterviewStatuses);
router.get("/interview-status/:id", getInterviewStatusById);
router.put("/interview-status/:id", updateInterviewStatus);
router.post("/interview-status/:id/feedback", addInterviewStatusFeedback);
router.post("/interview-status/:id/next-round", moveToNextRound);
router.post("/interview-status/:id/reject", rejectInterviewCandidate);
router.post("/interview-status/:id/on-hold", holdInterviewCandidate);
router.post("/interview-status/:id/send-offer", sendInterviewOffer);
router.post("/interview-status/export", exportInterviewStatus);
router.get("/offer-letter/dashboard", getOfferLetterDashboard);
router.get("/offer-letter", getOfferLetters);
router.get("/offer-letter/:id", getOfferLetterById);
router.post("/offer-letter", createOfferLetter);
router.put("/offer-letter/:id", updateOfferLetter);
router.delete("/offer-letter/:id", deleteOfferLetter);
router.post("/offer-letter/:id/approve", approveOfferLetter);
router.post("/offer-letter/:id/reject", rejectOfferLetter);
router.post("/offer-letter/:id/send", sendOfferLetter);
router.post("/offer-letter/:id/withdraw", withdrawOfferLetter);
router.get("/offer-letter/:id/pdf", getOfferLetterPdf);
router.post("/offer-letter/export", exportOfferLetters);
router.get("/hiring-report/dashboard", getHiringReportDashboard);
router.get("/hiring-report", getHiringReports);
router.post("/hiring-report/generate", generateHiringReport);
router.post("/hiring-report/export", exportHiringReport);
router.post("/hiring-report/email", emailHiringReport);
router.get("/hiring-report/download-log", getHiringReportDownloadLog);
router.get("/hiring-report/:id", getHiringReportById);
router.get("/job-post/dashboard", getJobPostDashboard);
router.get("/job-post", getJobPosts);
router.get("/job-post/:id", getJobPostById);
router.post("/job-post", createJobPost);
router.put("/job-post/:id", updateJobPost);
router.delete("/job-post/:id", deleteJobPost);
router.post("/job-post/:id/submit", submitJobPost);
router.post("/job-post/:id/approve", approveJobPost);
router.post("/job-post/:id/reject", rejectJobPost);
router.post("/job-post/:id/publish", publishJobPost);
router.post("/job-post/:id/close", closeJobPost);
router.post("/job-post/export", exportJobPosts);

export default router;
