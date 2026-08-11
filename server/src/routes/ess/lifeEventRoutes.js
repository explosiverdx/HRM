import express from "express";
import {
  approveLifeEvent,
  createLifeEvent,
  deleteLifeEvent,
  getLifeEvent,
  getLifeEvents,
  getLifeEventsDashboard,
  rejectLifeEvent,
  updateLifeEvent,
  uploadLifeEventDocument
} from "../../controllers/ess/lifeEventController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/dashboard", getLifeEventsDashboard);
router.get("/", getLifeEvents);
router.get("/:id", getLifeEvent);
router.post("/", createLifeEvent);
router.put("/:id", updateLifeEvent);
router.delete("/:id", deleteLifeEvent);
router.post("/:id/approve", approveLifeEvent);
router.post("/:id/reject", rejectLifeEvent);
router.post("/:id/upload-document", uploadLifeEventDocument);

export default router;
