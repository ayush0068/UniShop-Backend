const express = require("express");
const router  = express.Router();
const {
  placeOrder, getUserOrders, getOrder,
  cancelOrder, getShopOrders, updateOrderStatus,
} = require("../controllers/orderController");
const { protect, authorize } = require("../middleware/auth");

router.use(protect);  // all order routes require login

router.post("/place",       placeOrder);
router.get ("/my-orders",   getUserOrders);
router.get ("/shop-orders", authorize("shopOwner"), getShopOrders);
router.get ("/:id",         getOrder);
router.put ("/:id/cancel",  cancelOrder);
router.put ("/:id/status",  authorize("shopOwner","admin"), updateOrderStatus);

module.exports = router;
