import express from "express";
import {
  approveApproval,
  createApproval,
  getApproval,
  getApprovals,
  getApprovalsDashboard,
  rejectApproval,
  returnApproval,
  updateApproval
} from "../../controllers/ess/approvalController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/dashboard", getApprovalsDashboard);
router.get("/", getApprovals);
router.get("/:id", getApproval);
router.post("/", createApproval);
router.put("/:id", updateApproval);
router.post("/:id/approve", approveApproval);
router.post("/:id/reject", rejectApproval);
router.post("/:id/return", returnApproval);

export default router;
