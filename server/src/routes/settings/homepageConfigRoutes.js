import express from "express";
import {
  createHomepageCard,
  deleteHomepageCard,
  getHomepageConfig,
  resetHomepage,
  updateHomepageCard,
  updateHomepageConfig
} from "../../controllers/settings/homepageConfigController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/homepage-config", getHomepageConfig);
router.put("/homepage-config", updateHomepageConfig);
router.post("/homepage-card", createHomepageCard);
router.put("/homepage-card/:id", updateHomepageCard);
router.delete("/homepage-card/:id", deleteHomepageCard);
router.post("/homepage/reset", resetHomepage);

export default router;
