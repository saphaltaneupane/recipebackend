// backend/controllers/recipeController.js
import Recipe from "../models/Recipe.js";
import { cloudinary } from "../config/cloudinary.js";

// GET /api/recipes
export const getApproved = async (req, res) => {
  try {
    const { search, category, difficulty, page = 1, limit = 12 } = req.query;
    const filter = { status: "approved" };
    if (search) filter.title = { $regex: search, $options: "i" };
    if (category && category !== "All") filter.category = category;
    if (difficulty && difficulty !== "All") filter.difficulty = difficulty;

    const skip = (Number(page) - 1) * Number(limit);
    const [data, total] = await Promise.all([
      Recipe.find(filter)
        .populate("author", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Recipe.countDocuments(filter),
    ]);
    res.json({
      success: true,
      data,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// GET /api/recipes/:id
export const getOne = async (req, res) => {
  try {
    const recipe = await Recipe.findOne({
      _id: req.params.id,
      status: "approved",
    }).populate("author", "name");
    if (!recipe)
      return res
        .status(404)
        .json({ success: false, message: "Recipe not found" });
    res.json({ success: true, data: recipe });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// GET /api/recipes/my/all
export const getMy = async (req, res) => {
  try {
    const { search } = req.query;
    const filter = { author: req.user._id };
    if (search) filter.title = { $regex: search, $options: "i" };
    const data = await Recipe.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// GET /api/recipes/my/:id
export const getMyOne = async (req, res) => {
  try {
    const recipe = await Recipe.findOne({
      _id: req.params.id,
      author: req.user._id,
    });
    if (!recipe)
      return res
        .status(404)
        .json({ success: false, message: "Recipe not found" });
    res.json({ success: true, data: recipe });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// POST /api/recipes
export const create = async (req, res) => {
  try {
    if (!req.file)
      return res
        .status(400)
        .json({ success: false, message: "Image is required" });

    const {
      title,
      description,
      cookingTime,
      servings,
      difficulty,
      category,
      ingredients,
      steps,
    } = req.body;

    if (!title || !cookingTime)
      return res
        .status(400)
        .json({ success: false, message: "Title and cooking time required" });

    // ✅ Parse ingredients — name only (no quantity or unit)
    let parsedIngredients = [];
    try {
      parsedIngredients = JSON.parse(ingredients).map((ing) => ({
        name: ing.name,
      }));
    } catch {
      return res
        .status(400)
        .json({ success: false, message: "Invalid ingredients format" });
    }

    // ✅ Parse steps — stepNumber + instruction
    let parsedSteps = [];
    try {
      parsedSteps = JSON.parse(steps).map((s, idx) => ({
        stepNumber: s.stepNumber || idx + 1,
        instruction: s.instruction,
      }));
    } catch {
      return res
        .status(400)
        .json({ success: false, message: "Invalid steps format" });
    }

    const recipe = await Recipe.create({
      title,
      description,
      cookingTime: Number(cookingTime),
      servings: Number(servings) || 2,
      difficulty: difficulty || "Medium",
      category: category || "Dinner",
      ingredients: parsedIngredients,
      steps: parsedSteps,
      image: { url: req.file.path, publicId: req.file.filename },
      author: req.user._id,
      status: "pending",
    });

    res.status(201).json({
      success: true,
      data: recipe,
      message: "Recipe submitted for approval!",
    });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};

// PUT /api/recipes/:id
export const update = async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe)
      return res
        .status(404)
        .json({ success: false, message: "Recipe not found" });
    if (recipe.author.toString() !== req.user._id.toString())
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });

    const {
      title,
      description,
      cookingTime,
      servings,
      difficulty,
      category,
      ingredients,
      steps,
    } = req.body;

    if (title) recipe.title = title;
    if (description !== undefined) recipe.description = description;
    if (cookingTime) recipe.cookingTime = Number(cookingTime);
    if (servings) recipe.servings = Number(servings);
    if (difficulty) recipe.difficulty = difficulty;
    if (category) recipe.category = category;

    // ✅ Same — name only on update
    if (ingredients) {
      recipe.ingredients = JSON.parse(ingredients).map((ing) => ({
        name: ing.name,
      }));
    }
    if (steps) {
      recipe.steps = JSON.parse(steps).map((s, idx) => ({
        stepNumber: s.stepNumber || idx + 1,
        instruction: s.instruction,
      }));
    }

    if (req.file) {
      await cloudinary.uploader.destroy(recipe.image.publicId).catch(() => {});
      recipe.image = { url: req.file.path, publicId: req.file.filename };
    }

    recipe.status = "pending";
    recipe.adminNote = "";
    await recipe.save();

    res.json({
      success: true,
      data: recipe,
      message: "Recipe updated, pending re-approval",
    });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};

// DELETE /api/recipes/:id
export const remove = async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe)
      return res
        .status(404)
        .json({ success: false, message: "Recipe not found" });
    if (recipe.author.toString() !== req.user._id.toString())
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });

    await cloudinary.uploader.destroy(recipe.image.publicId).catch(() => {});
    await recipe.deleteOne();
    res.json({ success: true, message: "Recipe deleted" });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};
