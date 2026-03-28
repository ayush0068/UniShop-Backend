const jwt    = require("jsonwebtoken");
const crypto = require("crypto");
const User   = require("../models/User");
const config = require("../config/config");

/* ── helpers ─────────────────────────────────────────────────────────────── */
const signToken = (id) =>
  jwt.sign({ id }, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRE });

const sendTokenResponse = (user, statusCode, res, message = "Success") => {
  const token = signToken(user._id);
  res.status(statusCode).json({ success: true, message, token, user });
};

/* ── @route  POST /api/auth/register ─────────────────────────────────────── */
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    /* Validate */
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "Please provide name, email and password" });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
    }

    /* Check duplicate */
    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) {
      return res.status(400).json({ success: false, message: "An account with this email already exists" });
    }

    /* Only allow user / shopOwner self-registration */
    const allowedRoles = ["user", "shopOwner"];
    const userRole = allowedRoles.includes(role) ? role : "user";

    const user = await User.create({ name: name.trim(), email: email.toLowerCase().trim(), password, role: userRole });

    sendTokenResponse(user, 201, res, `Welcome to UNISHOP, ${user.name}! 🎉`);
  } catch (err) {
    next(err);
  }
};

/* ── @route  POST /api/auth/login ────────────────────────────────────────── */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Please provide email and password" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: "Your account has been deactivated. Please contact support." });
    }

    /* Update last login */
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    sendTokenResponse(user, 200, res, `Welcome back, ${user.name}!`);
  } catch (err) {
    next(err);
  }
};

/* ── @route  GET /api/auth/me ────────────────────────────────────────────── */
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

/* ── @route  PUT /api/auth/profile ───────────────────────────────────────── */
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone, avatar } = req.body;
    const updated = {};
    if (name)   updated.name   = name.trim();
    if (phone)  updated.phone  = phone.trim();
    if (avatar !== undefined) updated.avatar = avatar;

    const user = await User.findByIdAndUpdate(req.user._id, updated, { new: true, runValidators: true });
    res.json({ success: true, message: "Profile updated successfully!", user });
  } catch (err) {
    next(err);
  }
};

/* ── @route  PUT /api/auth/password ──────────────────────────────────────── */
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: "Please provide current and new password" });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: "New password must be at least 6 characters" });
    }

    const user = await User.findById(req.user._id).select("+password");

    if (!(await user.comparePassword(currentPassword))) {
      return res.status(401).json({ success: false, message: "Current password is incorrect" });
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: "Password changed successfully!" });
  } catch (err) {
    next(err);
  }
};

/* ── @route  POST /api/auth/address ──────────────────────────────────────── */
exports.addAddress = async (req, res, next) => {
  try {
    const { label, street, city, state, zipCode, phone, isDefault, _id } = req.body;

    if (!street || !city || !state || !zipCode) {
      return res.status(400).json({ success: false, message: "Street, city, state and pincode are required" });
    }

    const user = await User.findById(req.user._id);

    /* If setting as default, clear others */
    if (isDefault) {
      user.addresses.forEach((a) => (a.isDefault = false));
    }

    if (_id) {
      /* Edit existing */
      const idx = user.addresses.findIndex((a) => a._id.toString() === _id);
      if (idx === -1) return res.status(404).json({ success: false, message: "Address not found" });
      user.addresses[idx] = { ...user.addresses[idx].toObject(), label, street, city, state, zipCode, phone, isDefault: !!isDefault };
    } else {
      /* Add new */
      if (user.addresses.length === 0) req.body.isDefault = true;
      user.addresses.push({ label: label || "Home", street, city, state, zipCode, phone, isDefault: !!isDefault });
    }

    await user.save();
    res.json({ success: true, message: "Address saved!", addresses: user.addresses });
  } catch (err) {
    next(err);
  }
};

/* ── @route  DELETE /api/auth/address/:id ────────────────────────────────── */
exports.deleteAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const before = user.addresses.length;
    user.addresses = user.addresses.filter((a) => a._id.toString() !== req.params.id);

    if (user.addresses.length === before) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }

    /* Ensure at least one default */
    if (user.addresses.length > 0 && !user.addresses.some((a) => a.isDefault)) {
      user.addresses[0].isDefault = true;
    }

    await user.save();
    res.json({ success: true, message: "Address deleted!", addresses: user.addresses });
  } catch (err) {
    next(err);
  }
};
