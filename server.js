const express  = require("express");
const mongoose = require("mongoose");
const cors     = require("cors");
const morgan   = require("morgan");
const config   = require("./config/config");
const dotenv = require("dotenv");
dotenv.config();

const app = express();

/* ─── Middleware ─────────────────────────────────────────────────────────── */
app.use(cors({
  origin: [config.CLIENT_URL, "http://localhost:5173", "http://localhost:3000", "https://uni-shop-frontend-ngli.vercel.app/"],
  credentials: true,
  methods: ["GET","POST","PUT","DELETE","PATCH","OPTIONS"],
  allowedHeaders: ["Content-Type","Authorization"],
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
if (config.NODE_ENV === "development") app.use(morgan("dev"));

/* ─── Routes ─────────────────────────────────────────────────────────────── */
app.use("/api/auth",     require("./routes/auth"));
app.use("/api/shops",    require("./routes/shops"));
app.use("/api/products", require("./routes/products"));
app.use("/api/cart",     require("./routes/cart"));
app.use("/api/orders",   require("./routes/orders"));
app.use("/api/wishlist", require("./routes/wishlist"));
app.use("/api/reviews",  require("./routes/reviews"));
app.use("/api/admin",    require("./routes/admin"));

/* ─── Health check ───────────────────────────────────────────────────────── */
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "UNISHOP API is running 🚀",
    env:     config.NODE_ENV,
    time:    new Date().toISOString(),
  });
});

/* ─── 404 ────────────────────────────────────────────────────────────────── */
app.use("*", (req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found` });
});

/* ─── Global error handler ───────────────────────────────────────────────── */
app.use((err, req, res, next) => {
  console.error(`[ERR] ${req.method} ${req.path} →`, err.message);

  let status  = err.statusCode || err.status || 500;
  let message = err.message || "Internal Server Error";

  // Mongoose bad ObjectId
  if (err.name === "CastError")      { status = 400; message = `Invalid ${err.path}: ${err.value}`; }
  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    status = 400;
    message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
  }
  // Mongoose validation
  if (err.name === "ValidationError") {
    status  = 400;
    message = Object.values(err.errors).map((e) => e.message).join(", ");
  }
  // JWT
  if (err.name === "JsonWebTokenError")  { status = 401; message = "Invalid token"; }
  if (err.name === "TokenExpiredError")  { status = 401; message = "Token expired, please login again"; }

  res.status(status).json({
    success: false,
    message,
    ...(config.NODE_ENV === "development" && { stack: err.stack }),
  });
});

/* ─── DB + Server ────────────────────────────────────────────────────────── */
mongoose
  .connect(config.MONGO_URI)
  .then(() => {
    console.log("✅  MongoDB connected");
    app.listen(config.PORT, () => {
      console.log(`🚀  UNISHOP server → http://localhost:${config.PORT}`);
      console.log(`📡  Environment   → ${config.NODE_ENV}`);
    });
  })
  .catch((err) => {
    console.error("❌  MongoDB connection failed:", err.message);
    process.exit(1);
  });

module.exports = app;
