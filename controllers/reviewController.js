const Review  = require("../models/Review");
const Product = require("../models/Product");
const Shop    = require("../models/Shop");

/* helper – recalculate average rating for a model */
const recalcRating = async (Model, filter, field) => {
  const agg = await Review.aggregate([
    { $match: filter },
    { $group: { _id: null, avgRating: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  const avgRating   = agg[0] ? Math.round(agg[0].avgRating * 10) / 10 : 0;
  const totalRatings = agg[0]?.count || 0;
  await Model.findByIdAndUpdate(filter[field], { ratings: avgRating, totalRatings });
};

/* ── POST /api/reviews ───────────────────────────────────────────────────── */
exports.addReview = async (req, res, next) => {
  try {
    const { productId, shopId, rating, comment } = req.body;

    if (!rating || !comment) {
      return res.status(400).json({ success: false, message: "Rating and comment are required" });
    }
    if (!productId && !shopId) {
      return res.status(400).json({ success: false, message: "Either productId or shopId is required" });
    }

    /* Prevent duplicate product review */
    if (productId) {
      const existing = await Review.findOne({ user: req.user._id, product: productId });
      if (existing) return res.status(400).json({ success: false, message: "You have already reviewed this product" });
    }

    const review = await Review.create({
      user:    req.user._id,
      product: productId || undefined,
      shop:    shopId    || undefined,
      rating:  Number(rating),
      comment: comment.trim(),
    });

    /* Recalculate ratings */
    if (productId) {
      const mongoose = require("mongoose");
      await recalcRating(Product, { product: new mongoose.Types.ObjectId(productId) }, "product");
    }
    if (shopId) {
      const mongoose = require("mongoose");
      await recalcRating(Shop, { shop: new mongoose.Types.ObjectId(shopId) }, "shop");
    }

    await review.populate("user", "name avatar");
    res.status(201).json({ success: true, review, message: "Review submitted successfully! ⭐" });
  } catch (err) { next(err); }
};

/* ── GET /api/reviews/product/:productId ─────────────────────────────────── */
exports.getProductReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const mongoose = require("mongoose");
    const productId = new mongoose.Types.ObjectId(req.params.productId);

    const total   = await Review.countDocuments({ product: productId });
    const reviews = await Review.find({ product: productId })
      .populate("user", "name avatar")
      .sort("-createdAt")
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    /* Rating breakdown (1–5 star counts) */
    const breakdown = await Review.aggregate([
      { $match: { product: productId } },
      { $group: { _id: "$rating", count: { $sum: 1 } } },
      { $sort: { _id: -1 } },
    ]);

    res.json({
      success: true, reviews, total,
      totalPages: Math.ceil(total / Number(limit)),
      ratingBreakdown: breakdown,
    });
  } catch (err) { next(err); }
};

/* ── GET /api/reviews/shop/:shopId ───────────────────────────────────────── */
exports.getShopReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const mongoose = require("mongoose");
    const shopId = new mongoose.Types.ObjectId(req.params.shopId);

    const total   = await Review.countDocuments({ shop: shopId });
    const reviews = await Review.find({ shop: shopId })
      .populate("user", "name avatar")
      .sort("-createdAt")
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    res.json({ success: true, reviews, total, totalPages: Math.ceil(total / Number(limit)) });
  } catch (err) { next(err); }
};

/* ── DELETE /api/reviews/:id ─────────────────────────────────────────────── */
exports.deleteReview = async (req, res, next) => {
  try {
    const query = { _id: req.params.id };
    if (req.user.role !== "admin") query.user = req.user._id;

    const review = await Review.findOneAndDelete(query);
    if (!review) return res.status(404).json({ success: false, message: "Review not found" });

    /* Recalculate ratings after deletion */
    const mongoose = require("mongoose");
    if (review.product) await recalcRating(Product, { product: new mongoose.Types.ObjectId(review.product) }, "product");
    if (review.shop)    await recalcRating(Shop,    { shop:    new mongoose.Types.ObjectId(review.shop) },    "shop");

    res.json({ success: true, message: "Review deleted" });
  } catch (err) { next(err); }
};
