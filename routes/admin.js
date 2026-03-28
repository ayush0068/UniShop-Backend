const express = require("express");
const router  = express.Router();
const {
  getAnalytics, getAllUsers, getAllShops,
  updateShopStatus, toggleUserStatus, getAllOrders, deleteReview,
} = require("../controllers/adminController");
const { protect, authorize } = require("../middleware/auth");

// Every admin route requires login + admin role
router.use(protect, authorize("admin"));

router.get("/analytics",          getAnalytics);
router.get("/users",              getAllUsers);
router.get("/shops",              getAllShops);
router.get("/orders",             getAllOrders);
router.put("/shops/:id/status",   updateShopStatus);
router.put("/users/:id/toggle",   toggleUserStatus);
router.delete("/reviews/:id",     deleteReview);

module.exports = router;
