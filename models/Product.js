const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Product name is required"],
    trim: true,
    minlength: [3, "Name must be at least 3 characters"],
    maxlength: [200],
  },
  description: {
    type: String,
    required: [true, "Description is required"],
    minlength: [10, "Description must be at least 10 characters"],
    maxlength: [2000],
  },
  shop:          { type: mongoose.Schema.Types.ObjectId, ref: "Shop", required: true },
  price:         { type: Number, required: [true, "Price is required"], min: [0, "Price cannot be negative"] },
  originalPrice: { type: Number, min: 0, default: 0 },
  discount:      { type: Number, default: 0, min: 0, max: 100 },
  category:      { type: String, required: [true, "Category is required"], trim: true },
  subcategory:   { type: String, trim: true, default: "" },
  images:        [{ type: String }],
  stock:         { type: Number, default: 0, min: 0 },
  unit:          { type: String, default: "piece" },
  brand:         { type: String, trim: true, default: "" },
  sku:           { type: String, trim: true, default: "" },
  specifications:{ type: mongoose.Schema.Types.Mixed, default: {} },
  ratings:       { type: Number, default: 0, min: 0, max: 5 },
  totalRatings:  { type: Number, default: 0 },
  totalSold:     { type: Number, default: 0 },
  isActive:      { type: Boolean, default: true },
  isFeatured:    { type: Boolean, default: false },
  tags:          [{ type: String, trim: true }],
  weight:        { type: Number },
  dimensions:    { length: Number, width: Number, height: Number },
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

productSchema.virtual("discountPercent").get(function () {
  if (this.originalPrice && this.originalPrice > this.price) {
    return Math.round(((this.originalPrice - this.price) / this.originalPrice) * 100);
  }
  return 0;
});

productSchema.index({ name: "text", description: "text", brand: "text", tags: "text" });
productSchema.index({ shop: 1, category: 1, isActive: 1 });
productSchema.index({ price: 1, ratings: -1 });

module.exports = mongoose.model("Product", productSchema);
