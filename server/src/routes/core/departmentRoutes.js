import express from "express";
import { body } from "express-validator";
import { createDepartment, deleteDepartment, getDepartments, updateDepartment } from "../../controllers/core/departmentController.js";
import { authorize, protect } from "../../middleware/authMiddleware.js";
import { validate } from "../../middleware/validate.js";

const router = express.Router();

router.use(protect);
router
  .route("/")
  .get(getDepartments)
  .post(
    authorize("admin", "hr"),
    [body("name").trim().notEmpty().withMessage("Department name is required"), body("status").optional().isIn(["active", "inactive"])],
    validate,
    createDepartment
  );
router
  .route("/:id")
  .put(authorize("admin", "hr"), [body("name").optional().trim().notEmpty(), body("status").optional().isIn(["active", "inactive"])], validate, updateDepartment)
  .delete(authorize("admin"), deleteDepartment);

export default router;
