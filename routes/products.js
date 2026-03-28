const express = require("express");
const router  = express.Router();
const {
  getProducts, getProduct, createProduct,
  updateProduct, deleteProduct, getMyProducts,
} = require("../controllers/productController");
const { protect, authorize } = require("../middleware/auth");

router.get("/",             getProducts);
router.get("/my-products",  protect, authorize("shopOwner"), getMyProducts);
router.post("/",            protect, authorize("shopOwner"), createProduct);
router.get("/:id",          getProduct);
router.put("/:id",          protect, authorize("shopOwner"), updateProduct);
router.delete("/:id",       protect, authorize("shopOwner"), deleteProduct);

module.exports = router;
