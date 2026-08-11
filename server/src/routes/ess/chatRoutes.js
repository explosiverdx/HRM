import express from "express";
import {
  archiveConversation,
  deleteConversation,
  getConversation,
  getConversations,
  markConversationRead,
  sendMessage,
} from "../../controllers/ess/chatController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/conversations", getConversations);
router.get("/conversations/:id", getConversation);
router.post("/messages", sendMessage);
router.post("/conversations/:id/read", markConversationRead);
router.post("/conversations/:id/archive", archiveConversation);
router.delete("/conversations/:id", deleteConversation);

export default router;
