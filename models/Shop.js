const mongoose = require("mongoose");

const shopSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Shop name is required"],
    trim: true,
    minlength: [3, "Shop name must be at least 3 characters"],
    maxlength: [100, "Shop name cannot exceed 100 characters"],
  },
  description: {
    type: String,
    required: [true, "Description is required"],
    minlength: [20, "Description must be at least 20 characters"],
    maxlength: [1000],
  },
  owner:    { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  category: {
    type: String,
    required: [true, "Category is required"],
    enum: {
      values: ["electronics","clothing","grocery","books","sports","beauty","home","toys","food","other"],
      message: "Invalid category",
    },
  },
  location: {
    city:    { type: String, required: [true, "City is required"], trim: true },
    state:   { type: String, required: [true, "State is required"], trim: true },
    address: { type: String, required: [true, "Address is required"] },
    pincode: { type: String },
    coordinates: { lat: Number, lng: Number },
  },
  logo:    { type: String, default: "" },
  banner:  { type: String, default: "" },
  phone:   { type: String, default: "" },
  email:   { type: String, default: "" },
  website: { type: String, default: "" },
  status: {
    type: String,
    enum:    ["pending","approved","rejected","suspended"],
    default: "pending",
  },
  isActive:      { type: Boolean, default: true },
  ratings:       { type: Number, default: 0, min: 0, max: 5 },
  totalRatings:  { type: Number, default: 0 },
  totalProducts: { type: Number, default: 0 },
  totalOrders:   { type: Number, default: 0 },
  tags:          [{ type: String, trim: true }],
  workingHours: {
    open:  { type: String, default: "09:00" },
    close: { type: String, default: "21:00" },
  },
  socialLinks: {
    instagram: String,
    facebook:  String,
    twitter:   String,
  },
}, { timestamps: true });

shopSchema.index({ name: "text", description: "text", "tags": "text" });
shopSchema.index({ "location.city": 1, category: 1, status: 1 });
shopSchema.index({ owner: 1 });
shopSchema.index({ status: 1, isActive: 1 });

module.exports = mongoose.model("Shop", shopSchema);
