import express from "express";
import { body } from "express-validator";
import { login, me } from "../../controllers/auth/authController.js";
import { protect } from "../../middleware/authMiddleware.js";
import { validate } from "../../middleware/validate.js";

const router = express.Router();

router.post(
  "/login",
  [body("email").isEmail().withMessage("Valid email is required"), body("password").notEmpty().withMessage("Password is required")],
  validate,
  login
);
router.get("/me", protect, me);

export default router;
