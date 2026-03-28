const jwt    = require("jsonwebtoken");
const config = require("../config/config");
const User   = require("../models/User");

/**
 * protect – verify JWT and attach req.user
 */
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: "Access denied. Please login to continue." });
  }

  try {
    const decoded = jwt.verify(token, config.JWT_SECRET);
    const user    = await User.findById(decoded.id).select("-password");

    if (!user)          return res.status(401).json({ success: false, message: "User no longer exists." });
    if (!user.isActive) return res.status(403).json({ success: false, message: "Your account has been deactivated. Contact support." });

    req.user = user;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError")
      return res.status(401).json({ success: false, message: "Session expired. Please login again." });
    return res.status(401).json({ success: false, message: "Invalid authentication token." });
  }
};

/**
 * authorize – restrict to specific roles
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ success: false, message: "Not authenticated." });
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Required role: ${roles.join(" or ")}. Your role: ${req.user.role}`,
    });
  }
  next();
};

/**
 * optionalAuth – attach user if token present, continue either way
 */
const optionalAuth = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  }
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, config.JWT_SECRET);
    req.user = await User.findById(decoded.id).select("-password");
  } catch {}
  next();
};

module.exports = { protect, authorize, optionalAuth };
