import express from "express";
import {
  exportServiceCard,
  getServiceAssets,
  getServiceCard,
  getServiceCards,
  getServiceDocuments,
  getServiceHistory,
  getServiceTrainings,
  updateServiceCard,
  uploadServiceDocument
} from "../../controllers/ess/serviceCardController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/", getServiceCards);
router.get("/:employeeId", getServiceCard);
router.put("/:employeeId", updateServiceCard);
router.get("/:employeeId/history", getServiceHistory);
router.get("/:employeeId/documents", getServiceDocuments);
router.post("/:employeeId/documents", uploadServiceDocument);
router.get("/:employeeId/assets", getServiceAssets);
router.get("/:employeeId/trainings", getServiceTrainings);
router.post("/:employeeId/export", exportServiceCard);

export default router;
