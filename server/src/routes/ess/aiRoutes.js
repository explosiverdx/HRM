import express from "express";
import { chat, deleteHistory, getHistory, updateHistory } from "../../controllers/ess/aiController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/history", getHistory);
router.post("/chat", chat);
router.patch("/history/:id", updateHistory);
router.delete("/history/:id", deleteHistory);

export default router;
