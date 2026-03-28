const express = require("express");
const router  = express.Router();
const {
  getWishlist, addToWishlist, removeFromWishlist, checkWishlist,
} = require("../controllers/wishlistController");
const { protect } = require("../middleware/auth");

router.use(protect);

router.get   ("/",                   getWishlist);
router.post  ("/add",                addToWishlist);
router.get   ("/check/:productId",   checkWishlist);
router.delete("/remove/:productId",  removeFromWishlist);

module.exports = router;
