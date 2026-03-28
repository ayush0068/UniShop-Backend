const express = require("express");
const router  = express.Router();
const {
  register, login, getMe, updateProfile,
  changePassword, addAddress, deleteAddress,
} = require("../controllers/authController");
const { protect } = require("../middleware/auth");

// Public
router.post("/register", register);
router.post("/login",    login);

// Protected
router.get   ("/me",           protect, getMe);
router.put   ("/profile",      protect, updateProfile);
router.put   ("/password",     protect, changePassword);
router.post  ("/address",      protect, addAddress);
router.delete("/address/:id",  protect, deleteAddress);

module.exports = router;
