const User    = require("../models/User");
const Shop    = require("../models/Shop");
const Order   = require("../models/Order");
const Product = require("../models/Product");
const Review  = require("../models/Review");

/* ── GET /api/admin/analytics ────────────────────────────────────────────── */
exports.getAnalytics = async (req, res, next) => {
  try {
    const [totalUsers, totalShops, totalOrders, pendingShops, totalProducts, cancelledOrders] = await Promise.all([
      User.countDocuments({ role: "user" }),
      Shop.countDocuments({ status: "approved" }),
      Order.countDocuments(),
      Shop.countDocuments({ status: "pending" }),
      Product.countDocuments({ isActive: true }),
      Order.countDocuments({ status: "cancelled" }),
    ]);

    /* Total revenue */
    const revenueAgg = await Order.aggregate([
      { $match: { status: { $in: ["delivered","confirmed","processing","shipped"] } } },
      { $group: { _id: null, totalRevenue: { $sum: "$totalAmount" } } },
    ]);

    /* Monthly revenue – last 6 months */
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyRevenue = await Order.aggregate([
      { $match: { status: { $ne: "cancelled" }, createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id:     { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          revenue: { $sum: "$totalAmount" },
          orders:  { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);

    /* Revenue by shop category */
    const categoryRevenue = await Order.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      { $unwind: "$items" },
      {
        $lookup: {
          from:         "shops",
          localField:   "items.shop",
          foreignField: "_id",
          as:           "shopData",
        },
      },
      { $unwind: { path: "$shopData", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id:     "$shopData.category",
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
          orders:  { $sum: 1 },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 10 },
    ]);

    /* Recent orders */
    const recentOrders = await Order.find()
      .populate("user", "name email")
      .sort("-createdAt")
      .limit(10);

    /* New users this month */
    const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0,0,0,0);
    const newUsersThisMonth = await User.countDocuments({ createdAt: { $gte: startOfMonth } });
    const newShopsThisMonth = await Shop.countDocuments({ createdAt: { $gte: startOfMonth } });
    const newOrdersThisMonth = await Order.countDocuments({ createdAt: { $gte: startOfMonth } });

    res.json({
      success: true,
      analytics: {
        totalUsers, totalShops, totalOrders, pendingShops,
        totalProducts, cancelledOrders,
        totalRevenue:    revenueAgg[0]?.totalRevenue || 0,
        monthlyRevenue,
        categoryRevenue,
        recentOrders,
        newUsersThisMonth,
        newShopsThisMonth,
        newOrdersThisMonth,
      },
    });
  } catch (err) { next(err); }
};

/* ── GET /api/admin/users ────────────────────────────────────────────────── */
exports.getAllUsers = async (req, res, next) => {
  try {
    const { role, search, page = 1, limit = 20, sort = "-createdAt" } = req.query;

    const query = {};
    if (role)   query.role = role;
    if (search) {
      const re = new RegExp(search.trim(), "i");
      query.$or = [{ name: re }, { email: re }];
    }

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await User.countDocuments(query);
    const users = await User.find(query).sort(sort).skip(skip).limit(Number(limit));

    res.json({ success: true, users, total, totalPages: Math.ceil(total / Number(limit)), currentPage: Number(page) });
  } catch (err) { next(err); }
};

/* ── GET /api/admin/shops ────────────────────────────────────────────────── */
exports.getAllShops = async (req, res, next) => {
  try {
    const { status, category, search, page = 1, limit = 20, sort = "-createdAt" } = req.query;

    const query = {};
    if (status)   query.status   = status;
    if (category) query.category = category;
    if (search) {
      const re = new RegExp(search.trim(), "i");
      query.$or = [{ name: re }, { description: re }];
    }

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await Shop.countDocuments(query);
    const shops = await Shop.find(query)
      .populate("owner", "name email phone")
      .sort(sort)
      .skip(skip)
      .limit(Number(limit));

    res.json({ success: true, shops, total, totalPages: Math.ceil(total / Number(limit)), currentPage: Number(page) });
  } catch (err) { next(err); }
};

/* ── PUT /api/admin/shops/:id/status ─────────────────────────────────────── */
exports.updateShopStatus = async (req, res, next) => {
  try {
    const { status, reason } = req.body;
    const valid = ["pending","approved","rejected","suspended"];

    if (!status || !valid.includes(status)) {
      return res.status(400).json({ success: false, message: `Status must be one of: ${valid.join(", ")}` });
    }

    const shop = await Shop.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    ).populate("owner", "name email");

    if (!shop) return res.status(404).json({ success: false, message: "Shop not found" });

    res.json({ success: true, shop, message: `Shop "${shop.name}" has been ${status}` });
  } catch (err) { next(err); }
};

/* ── PUT /api/admin/users/:id/toggle ─────────────────────────────────────── */
exports.toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    if (user.role === "admin") return res.status(403).json({ success: false, message: "Cannot modify admin accounts" });

    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      user,
      message: `User "${user.name}" has been ${user.isActive ? "activated" : "deactivated"}`,
    });
  } catch (err) { next(err); }
};

/* ── GET /api/admin/orders ───────────────────────────────────────────────── */
exports.getAllOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20, sort = "-createdAt" } = req.query;

    const query = {};
    if (status) query.status = status;

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .populate("user", "name email phone")
      .sort(sort)
      .skip(skip)
      .limit(Number(limit));

    res.json({ success: true, orders, total, totalPages: Math.ceil(total / Number(limit)), currentPage: Number(page) });
  } catch (err) { next(err); }
};

/* ── DELETE /api/admin/reviews/:id ───────────────────────────────────────── */
exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: "Review not found" });
    res.json({ success: true, message: "Review removed by admin" });
  } catch (err) { next(err); }
};
