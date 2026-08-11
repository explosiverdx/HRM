import express from "express";
import {
  archiveMessage,
  deleteMessage,
  getInboxMessage,
  getMyInbox,
  getUnreadCount,
  markAllRead,
  markAsRead,
  replyMessage,
} from "../../controllers/ess/inboxController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/my/unread-count", getUnreadCount);
router.get("/my", getMyInbox);
router.post("/mark-all-read", markAllRead);
router.get("/:id", getInboxMessage);
router.post("/:id/read", markAsRead);
router.post("/:id/archive", archiveMessage);
router.delete("/:id", deleteMessage);
router.post("/:id/reply", replyMessage);

export default router;
