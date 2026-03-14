// backend/models/Recipe.js
import mongoose from "mongoose";

// Step schema
const stepSchema = new mongoose.Schema({
  stepNumber: { type: Number, required: true },
  instruction: { type: String, required: true },
});

// Recipe schema
const recipeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    image: {
      url: { type: String, required: true },
      publicId: { type: String, required: true },
    },
    cookingTime: { type: Number, required: true, min: 1 },
    servings: { type: Number, default: 2, min: 1 },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      default: "Medium",
    },
    category: {
      type: String,
      enum: ["Breakfast", "Lunch", "Dinner", "Snack", "Dessert", "Drink"],
      default: "Dinner",
    },
    ingredients: [{ name: { type: String, required: true } }],
    steps: { type: [stepSchema], required: true },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    adminNote: { type: String, default: "" },
  },
  { timestamps: true },
);

// Indexes
recipeSchema.index({ status: 1, createdAt: -1 });
recipeSchema.index({ title: "text" });

// Export as default for ES Module
export default mongoose.model("Recipe", recipeSchema);
