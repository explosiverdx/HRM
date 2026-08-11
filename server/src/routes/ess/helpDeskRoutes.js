import express from "express";
import {
  createAttachment,
  createComment,
  createTicket,
  deleteTicket,
  getAnnouncements,
  getDashboard,
  getKnowledgeBase,
  getTicket,
  getTickets,
  updateTicket
} from "../../controllers/ess/helpDeskController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/dashboard", getDashboard);
router.get("/tickets", getTickets);
router.get("/tickets/:id", getTicket);
router.post("/tickets", createTicket);
router.put("/tickets/:id", updateTicket);
router.delete("/tickets/:id", deleteTicket);
router.post("/comments", createComment);
router.post("/attachments", createAttachment);
router.get("/knowledge-base", getKnowledgeBase);
router.get("/announcements", getAnnouncements);

export default router;
