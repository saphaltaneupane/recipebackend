import { Router } from "express";
import * as ctrl from "../controllers/recipeController.js";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../config/cloudinary.js";

const router = Router();

// Public - list all approved
router.get("/", ctrl.getApproved);

// /my routes MUST be before /:id — otherwise "my" gets caught as an :id param
router.get("/my/all", protect, ctrl.getMy);
router.get("/my/:id", protect, ctrl.getMyOne);

//  Public - single recipe (after /my routes)
router.get("/:id", ctrl.getOne);

// Protected CRUD
router.post("/", protect, upload.single("image"), ctrl.create);
router.put("/:id", protect, upload.single("image"), ctrl.update);
router.delete("/:id", protect, ctrl.remove);

export default router;
