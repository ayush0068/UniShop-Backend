const mongoose = require("mongoose");
const bcrypt   = require("bcryptjs");
const config   = require("../config/config");

const addressSchema = new mongoose.Schema({
  label:    { type: String, default: "Home", maxlength: 30 },
  street:   { type: String, required: [true, "Street is required"] },
  city:     { type: String, required: [true, "City is required"] },
  state:    { type: String, required: [true, "State is required"] },
  zipCode:  { type: String, required: [true, "Pincode is required"] },
  phone:    { type: String },
  isDefault:{ type: Boolean, default: false },
}, { _id: true });

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Name is required"],
    trim: true,
    minlength: [2, "Name must be at least 2 characters"],
    maxlength: [60, "Name cannot exceed 60 characters"],
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, "Please enter a valid email"],
  },
  password: {
    type: String,
    required: [true, "Password is required"],
    minlength: [6, "Password must be at least 6 characters"],
    select: false,
  },
  role:     { type: String, enum: ["user","shopOwner","admin"], default: "user" },
  avatar:   { type: String, default: "" },
  phone:    { type: String, default: "" },
  isActive: { type: Boolean, default: true },
  lastLogin:{ type: Date },
  addresses:[ addressSchema ],
  resetPasswordToken:   String,
  resetPasswordExpire:  Date,
}, { timestamps: true });

/* ─── Hash password before save ─────────────────────────────────────────── */
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, config.BCRYPT_SALT_ROUNDS);
  next();
});

/* ─── Compare password ───────────────────────────────────────────────────── */
userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

/* ─── Strip password from JSON output ───────────────────────────────────── */
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpire;
  return obj;
};

module.exports = mongoose.model("User", userSchema);
