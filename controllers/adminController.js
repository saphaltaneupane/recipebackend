import Recipe from "../models/Recipe.js";
import User from "../models/User.js";
import { cloudinary } from "../config/cloudinary.js";

// GET /api/admin/recipes
export const getAllRecipes = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status && status !== "all") filter.status = status;
    const skip = (Number(page) - 1) * Number(limit);
    const [data, total] = await Promise.all([
      Recipe.find(filter)
        .populate("author", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Recipe.countDocuments(filter),
    ]);
    res.json({ success: true, data, total });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// GET /api/admin/recipes/:id
export const getOne = async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id).populate(
      "author",
      "name email",
    );
    if (!recipe)
      return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, data: recipe });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// PATCH /api/admin/recipes/:id/approve
export const approve = async (req, res) => {
  try {
    const recipe = await Recipe.findByIdAndUpdate(
      req.params.id,
      { status: "approved", adminNote: "" },
      { new: true },
    ).populate("author", "name email");
    if (!recipe)
      return res.status(404).json({ success: false, message: "Not found" });
    res.json({
      success: true,
      data: recipe,
      message: "Recipe approved and is now public!",
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// PATCH /api/admin/recipes/:id/reject
export const reject = async (req, res) => {
  try {
    const { reason = "Did not meet our guidelines." } = req.body;
    const recipe = await Recipe.findByIdAndUpdate(
      req.params.id,
      { status: "rejected", adminNote: reason },
      { new: true },
    ).populate("author", "name email");
    if (!recipe)
      return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, data: recipe, message: "Recipe rejected." });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// DELETE /api/admin/recipes/:id — admin can delete any recipe regardless of status
export const deleteRecipe = async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);

    if (!recipe)
      return res
        .status(404)
        .json({ success: false, message: "Recipe not found" });

    // Remove image from Cloudinary
    if (recipe.image?.publicId) {
      await cloudinary.uploader.destroy(recipe.image.publicId).catch(() => {});
    }

    await recipe.deleteOne();

    res.json({ success: true, message: "Recipe deleted successfully." });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// GET /api/admin/stats
export const stats = async (req, res) => {
  try {
    const [total, pending, approved, rejected, users] = await Promise.all([
      Recipe.countDocuments(),
      Recipe.countDocuments({ status: "pending" }),
      Recipe.countDocuments({ status: "approved" }),
      Recipe.countDocuments({ status: "rejected" }),
      User.countDocuments({ role: "user" }),
    ]);
    res.json({
      success: true,
      data: { total, pending, approved, rejected, users },
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// GET /api/admin/users
export const getUsers = async (req, res) => {
  try {
    const data = await User.find({ role: "user" })
      .select("-password")
      .sort({ createdAt: -1 });
    res.json({ success: true, data });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// DELETE /api/admin/users/:id
export const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    if (user.role === "admin")
      return res
        .status(403)
        .json({ success: false, message: "Cannot delete an admin" });

    // Delete all their recipes too
    await Recipe.deleteMany({ author: user._id });
    await user.deleteOne();

    res.json({
      success: true,
      message: "User and their recipes deleted successfully",
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};
