import express from "express";
import {
  getEmployeeLocation,
  getGeofenceStatus,
  getLiveLocations,
  getLocationSummary,
  getRouteHistory,
  updateLocation
} from "../../controllers/attendance/locationController.js";
import { authorize, protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.post("/update", updateLocation);
router.get("/live", authorize("admin", "hr"), getLiveLocations);
router.get("/summary", authorize("admin", "hr"), getLocationSummary);
router.get("/employee/:employeeId", authorize("admin", "hr"), getEmployeeLocation);
router.get("/route/:employeeId", authorize("admin", "hr"), getRouteHistory);
router.get("/geofence-status/:employeeId", authorize("admin", "hr"), getGeofenceStatus);

export default router;
