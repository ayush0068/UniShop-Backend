const Wishlist = require("../models/Wishlist");
const Product  = require("../models/Product");

/* ── GET /api/wishlist ───────────────────────────────────────────────────── */
exports.getWishlist = async (req, res, next) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
      path: "products",
      select: "name price originalPrice images ratings totalRatings stock isActive brand",
      populate: { path: "shop", select: "name logo status" },
    });
    res.json({ success: true, products: wishlist?.products?.filter((p) => p && p.isActive) || [] });
  } catch (err) { next(err); }
};

/* ── POST /api/wishlist/add ──────────────────────────────────────────────── */
exports.addToWishlist = async (req, res, next) => {
  try {
    const { productId } = req.body;
    if (!productId) return res.status(400).json({ success: false, message: "Product ID is required" });

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    let wishlist = await Wishlist.findOne({ user: req.user._id });

    if (!wishlist) {
      wishlist = await Wishlist.create({ user: req.user._id, products: [productId] });
    } else {
      const alreadyIn = wishlist.products.map((p) => p.toString()).includes(productId.toString());
      if (alreadyIn) return res.json({ success: true, message: "Already in wishlist" });
      wishlist.products.push(productId);
      await wishlist.save();
    }

    res.json({ success: true, message: "Added to wishlist ❤️" });
  } catch (err) { next(err); }
};

/* ── DELETE /api/wishlist/remove/:productId ──────────────────────────────── */
exports.removeFromWishlist = async (req, res, next) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) return res.status(404).json({ success: false, message: "Wishlist not found" });

    const before = wishlist.products.length;
    wishlist.products = wishlist.products.filter((p) => p.toString() !== req.params.productId);

    if (wishlist.products.length === before) {
      return res.status(404).json({ success: false, message: "Product not in wishlist" });
    }

    await wishlist.save();
    res.json({ success: true, message: "Removed from wishlist" });
  } catch (err) { next(err); }
};

/* ── GET /api/wishlist/check/:productId ──────────────────────────────────── */
exports.checkWishlist = async (req, res, next) => {
  try {
    const wishlist    = await Wishlist.findOne({ user: req.user._id });
    const isInWishlist = wishlist?.products.map((p) => p.toString()).includes(req.params.productId) || false;
    res.json({ success: true, isInWishlist });
  } catch (err) { next(err); }
};
