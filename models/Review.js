const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema({
  user:       { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  product:    { type: mongoose.Schema.Types.ObjectId, ref: "Product", default: null },
  shop:       { type: mongoose.Schema.Types.ObjectId, ref: "Shop",    default: null },
  rating:     { type: Number, required: [true, "Rating is required"], min: 1, max: 5 },
  comment:    { type: String, required: [true, "Comment is required"], minlength: 10, maxlength: 1000 },
  images:     [String],
  likes:      [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  isVerified: { type: Boolean, default: false },
}, { timestamps: true });

// Prevent duplicate reviews per user per product
reviewSchema.index({ user: 1, product: 1 }, { unique: true, sparse: true });
reviewSchema.index({ product: 1, createdAt: -1 });
reviewSchema.index({ shop: 1, createdAt: -1 });

module.exports = mongoose.model("Review", reviewSchema);
