const mongoose = require("mongoose");

const cartItemSchema = new mongoose.Schema({
  product:  { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  shop:     { type: mongoose.Schema.Types.ObjectId, ref: "Shop" },
  quantity: { type: Number, default: 1, min: 1, max: 100 },
});

const cartSchema = new mongoose.Schema({
  user:  { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  items: [cartItemSchema],
}, { timestamps: true });

module.exports = mongoose.model("Cart", cartSchema);
