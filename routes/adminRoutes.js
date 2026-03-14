// backend/routes/adminRoutes.js
import express from "express";
import * as adminCtrl from "../controllers/adminController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/recipes", protect, adminOnly, adminCtrl.getAllRecipes);
router.get("/recipes/:id", protect, adminOnly, adminCtrl.getOne);
router.patch("/recipes/:id/approve", protect, adminOnly, adminCtrl.approve);
router.patch("/recipes/:id/reject", protect, adminOnly, adminCtrl.reject);
router.delete("/recipes/:id", protect, adminOnly, adminCtrl.deleteRecipe);
router.get("/stats", protect, adminOnly, adminCtrl.stats);
router.get("/users", protect, adminOnly, adminCtrl.getUsers);
router.delete("/users/:id", protect, adminOnly, adminCtrl.deleteUser);

export default router;
