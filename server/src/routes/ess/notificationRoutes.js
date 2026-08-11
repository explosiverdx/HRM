import express from "express";
import {
  archiveNotification,
  bulkArchive,
  bulkDelete,
  bulkRead,
  deleteNotification,
  getMyNotifications,
  getNotification,
  getPreferences,
  getUnreadCount,
  markAllRead,
  markAsRead,
  markAsUnread,
  updatePreferences,
} from "../../controllers/ess/notificationController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/my", getMyNotifications);
router.get("/my/unread-count", getUnreadCount);
router.get("/preferences", getPreferences);
router.put("/preferences", updatePreferences);
router.post("/mark-all-read", markAllRead);
router.post("/bulk-read", bulkRead);
router.post("/bulk-archive", bulkArchive);
router.post("/bulk-delete", bulkDelete);
router.get("/:id", getNotification);
router.post("/:id/read", markAsRead);
router.post("/:id/unread", markAsUnread);
router.post("/:id/archive", archiveNotification);
router.delete("/:id", deleteNotification);

export default router;
