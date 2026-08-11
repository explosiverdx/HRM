import express from "express";
import { body } from "express-validator";
import { createUser, deleteUser, getUsers, updateUser } from "../../controllers/core/userController.js";
import { authorize, protect } from "../../middleware/authMiddleware.js";
import { validate } from "../../middleware/validate.js";

const router = express.Router();
const roles = ["admin", "hr", "employee"];

router.use(protect, authorize("admin"));
router
  .route("/")
  .get(getUsers)
  .post(
    [
      body("name").trim().notEmpty().withMessage("Name is required"),
      body("email").isEmail().withMessage("Valid email is required"),
      body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters"),
      body("role").isIn(roles).withMessage("Role is invalid")
    ],
    validate,
    createUser
  );
router
  .route("/:id")
  .put([body("role").optional().isIn(roles), body("status").optional().isIn(["active", "inactive"])], validate, updateUser)
  .delete(deleteUser);

export default router;
