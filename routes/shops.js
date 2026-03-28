const express  = require("express");
const router   = express.Router();
const {
  getShops, getShop, createShop, updateShop,
  getMyShop, getSearchSuggestions, getCities,
} = require("../controllers/shopController");
const { protect, authorize, optionalAuth } = require("../middleware/auth");

router.get("/",                    optionalAuth, getShops);   // admin can query all statuses
router.get("/cities",              getCities);
router.get("/search/suggestions",  getSearchSuggestions);
router.get("/my-shop",             protect, authorize("shopOwner"), getMyShop);
router.post("/",                   protect, authorize("shopOwner"), createShop);
router.get("/:id",                 getShop);
router.put("/:id",                 protect, authorize("shopOwner"), updateShop);

module.exports = router;
