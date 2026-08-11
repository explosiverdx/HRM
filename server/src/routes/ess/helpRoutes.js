import express from "express";
import {
  createTicket,
  getArticle,
  getArticles,
  getFaqs,
  getMyTickets,
  getTicket,
} from "../../controllers/ess/helpController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/articles", getArticles);
router.get("/articles/:id", getArticle);
router.get("/faqs", getFaqs);
router.post("/tickets", createTicket);
router.get("/tickets/my", getMyTickets);
router.get("/tickets/:id", getTicket);

export default router;
