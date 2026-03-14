import jwt from "jsonwebtoken";
import User from "../models/User.js";

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

const respond = (user, status, res) => {
  const token = signToken(user._id);
  res.status(status).json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
};

// POST /api/auth/register
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });

    if (await User.findOne({ email }))
      return res
        .status(409)
        .json({ success: false, message: "Email already registered" });

    const user = await User.create({ name, email, password });

    respond(user, 201, res);
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// POST /api/auth/login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res
        .status(400)
        .json({ success: false, message: "Email and password required" });

    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.matchPassword(password)))
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });

    // ✅ Block deleted users from logging in
    if (user.isDeleted)
      return res
        .status(403)
        .json({
          success: false,
          message: "Your account has been deactivated. Please contact support.",
        });

    respond(user, 200, res);
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// GET /api/auth/me
export const getMe = (req, res) => {
  res.json({ success: true, user: req.user });
};

// PATCH /api/auth/me
export const updateMe = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || name.trim().length < 2) {
      return res
        .status(400)
        .json({ success: false, message: "Valid name is required" });
    }

    const user = await User.findById(req.user._id);
    user.name = name;
    await user.save();

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      message: "Username updated successfully",
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// PATCH /api/auth/me/password
export const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword)
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });

    if (newPassword.length < 6)
      return res
        .status(400)
        .json({
          success: false,
          message: "Password must be at least 6 characters",
        });

    const user = await User.findById(req.user._id).select("+password");

    if (!(await user.matchPassword(currentPassword)))
      return res
        .status(401)
        .json({ success: false, message: "Current password is incorrect" });

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: "Password updated successfully" });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};
