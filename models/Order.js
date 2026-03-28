const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  product:  { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
  shop:     { type: mongoose.Schema.Types.ObjectId, ref: "Shop" },
  name:     { type: String, required: true },
  image:    { type: String, default: "" },
  price:    { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
});

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true },
  user:        { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  items:       [orderItemSchema],
  deliveryAddress: {
    name:    { type: String, required: true },
    street:  { type: String, required: true },
    city:    { type: String, required: true },
    state:   { type: String, required: true },
    zipCode: { type: String, required: true },
    phone:   { type: String, required: true },
  },
  itemsTotal:   { type: Number, required: true },
  deliveryFee:  { type: Number, default: 49 },
  discount:     { type: Number, default: 0 },
  totalAmount:  { type: Number, required: true },
  status: {
    type: String,
    enum:    ["pending","confirmed","processing","shipped","delivered","cancelled","refunded"],
    default: "pending",
  },
  paymentMethod: { type: String, enum: ["cod","online","upi","card"], default: "cod" },
  paymentStatus: { type: String, enum: ["pending","paid","failed","refunded"],  default: "pending" },
  paymentId:     { type: String, default: "" },
  notes:         { type: String, default: "" },
  statusHistory: [{
    status:    String,
    note:      String,
    timestamp: { type: Date, default: Date.now },
  }],
  estimatedDelivery: Date,
  deliveredAt:  Date,
  cancelledAt:  Date,
  cancelReason: { type: String, default: "" },
}, { timestamps: true });

orderSchema.pre("save", function (next) {
  if (!this.orderNumber) {
    const ts  = Date.now().toString().slice(-8);
    const rnd = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.orderNumber = `UNI-${ts}-${rnd}`;
  }
  next();
});

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ "items.shop": 1, status: 1 });
orderSchema.index({ status: 1 });

module.exports = mongoose.model("Order", orderSchema);
