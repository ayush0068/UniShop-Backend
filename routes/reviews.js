const express = require("express");
const router  = express.Router();
const {
  addReview, getProductReviews, getShopReviews, deleteReview,
} = require("../controllers/reviewController");
const { protect } = require("../middleware/auth");

router.post("/" ,                    protect, addReview);
router.get ("/product/:productId",   getProductReviews);
router.get ("/shop/:shopId",         getShopReviews);
router.delete("/:id",               protect, deleteReview);

module.exports = router;
