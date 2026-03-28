const Order   = require("../models/Order");
const Cart    = require("../models/Cart");
const Product = require("../models/Product");
const Shop    = require("../models/Shop");

/* ── POST /api/orders/place ──────────────────────────────────────────────── */
exports.placeOrder = async (req, res, next) => {
  try {
    const { deliveryAddress, paymentMethod = "cod", notes } = req.body;

    /* Validate delivery address */
    const { name, street, city, state, zipCode, phone } = deliveryAddress || {};
    if (!name || !street || !city || !state || !zipCode || !phone) {
      return res.status(400).json({ success: false, message: "Complete delivery address with name, street, city, state, pincode and phone is required" });
    }

    /* Load cart */
    const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: "Your cart is empty. Add items before placing an order." });
    }

    /* Validate each item */
    const errors = [];
    for (const item of cart.items) {
      if (!item.product || !item.product.isActive) {
        errors.push(`Product "${item.product?.name || "Unknown"}" is no longer available`);
        continue;
      }
      if (item.product.stock < item.quantity) {
        errors.push(`Insufficient stock for "${item.product.name}". Available: ${item.product.stock}, Requested: ${item.quantity}`);
      }
    }
    if (errors.length) return res.status(400).json({ success: false, message: errors.join(". ") });

    /* Build order items */
    const items = cart.items.map((i) => ({
      product:  i.product._id,
      shop:     i.product.shop,
      name:     i.product.name,
      image:    i.product.images?.[0] || "",
      price:    i.product.price,
      quantity: i.quantity,
    }));

    const itemsTotal  = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const deliveryFee = itemsTotal >= 499 ? 0 : 49;
    const totalAmount = itemsTotal + deliveryFee;

    /* Create order */
    const order = await Order.create({
      user: req.user._id,
      items,
      deliveryAddress: { name, street, city, state, zipCode, phone },
      itemsTotal,
      deliveryFee,
      totalAmount,
      paymentMethod,
      notes: notes || "",
      statusHistory: [{ status: "pending", note: "Order placed by customer" }],
    });

    /* Decrement stock in parallel */
    await Promise.all(
      cart.items.map((item) =>
        Product.findByIdAndUpdate(item.product._id, {
          $inc: { stock: -item.quantity, totalSold: item.quantity },
        })
      )
    );

    /* Update shop order count */
    const shopIds = [...new Set(items.map((i) => i.shop?.toString()).filter(Boolean))];
    await Promise.all(shopIds.map((id) => Shop.findByIdAndUpdate(id, { $inc: { totalOrders: 1 } })));

    /* Clear cart */
    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });

    await order.populate([
      { path: "user", select: "name email phone" },
      { path: "items.product", select: "name images" },
    ]);

    res.status(201).json({ success: true, order, message: "Order placed successfully! 🎉" });
  } catch (err) { next(err); }
};

/* ── GET /api/orders/my-orders ───────────────────────────────────────────── */
exports.getUserOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const query = { user: req.user._id };
    if (status) query.status = status;

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .populate("items.product", "name images price brand")
      .sort("-createdAt")
      .skip(skip)
      .limit(Number(limit));

    res.json({
      success: true, orders, total,
      totalPages: Math.ceil(total / Number(limit)),
      currentPage: Number(page),
    });
  } catch (err) { next(err); }
};

/* ── GET /api/orders/:id ─────────────────────────────────────────────────── */
exports.getOrder = async (req, res, next) => {
  try {
    const query = { _id: req.params.id };
    /* Admin can see any order; users see only their own */
    if (req.user.role !== "admin") query.user = req.user._id;

    const order = await Order.findOne(query)
      .populate("user", "name email phone")
      .populate("items.product", "name images price brand");

    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    res.json({ success: true, order });
  } catch (err) { next(err); }
};

/* ── PUT /api/orders/:id/cancel ──────────────────────────────────────────── */
exports.cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    if (!["pending", "confirmed"].includes(order.status)) {
      return res.status(400).json({ success: false, message: `Cannot cancel order in "${order.status}" status. Only pending or confirmed orders can be cancelled.` });
    }

    const reason = req.body.reason || "Cancelled by customer";
    order.status      = "cancelled";
    order.cancelledAt = new Date();
    order.cancelReason = reason;
    order.statusHistory.push({ status: "cancelled", note: reason });

    /* Restore stock */
    await Promise.all(
      order.items.map((item) =>
        Product.findByIdAndUpdate(item.product, {
          $inc: { stock: item.quantity, totalSold: -item.quantity },
        })
      )
    );

    await order.save();
    res.json({ success: true, order, message: "Order cancelled successfully" });
  } catch (err) { next(err); }
};

/* ── GET /api/orders/shop-orders  (shopOwner) ────────────────────────────── */
exports.getShopOrders = async (req, res, next) => {
  try {
    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) return res.status(404).json({ success: false, message: "Shop not found" });

    const { status, page = 1, limit = 20 } = req.query;
    const query = { "items.shop": shop._id };
    if (status) query.status = status;

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await Order.countDocuments(query);

    const orders = await Order.find(query)
      .populate("user", "name email phone")
      .sort("-createdAt")
      .skip(skip)
      .limit(Number(limit));

    /* Calculate shop earnings from delivered/active orders */
    const earningsAgg = await Order.aggregate([
      { $match: { "items.shop": shop._id, status: { $in: ["delivered","confirmed","processing","shipped"] } } },
      { $unwind: "$items" },
      { $match: { "items.shop": shop._id } },
      { $group: { _id: null, total: { $sum: { $multiply: ["$items.price", "$items.quantity"] } } } },
    ]);

    res.json({
      success: true, orders, total,
      totalPages: Math.ceil(total / Number(limit)),
      totalEarnings: earningsAgg[0]?.total || 0,
      shop,
    });
  } catch (err) { next(err); }
};

/* ── PUT /api/orders/:id/status  (shopOwner / admin) ────────────────────── */
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const validStatuses = ["pending","confirmed","processing","shipped","delivered","cancelled","refunded"];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status. Must be one of: ${validStatuses.join(", ")}` });
    }

    const updates = {
      status,
      $push: { statusHistory: { status, note: note || `Order ${status}` } },
    };

    if (status === "delivered") {
      updates.deliveredAt   = new Date();
      updates.paymentStatus = "paid";
    }

    const order = await Order.findByIdAndUpdate(req.params.id, updates, { new: true })
      .populate("user", "name email");

    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    res.json({ success: true, order, message: `Order status updated to "${status}"` });
  } catch (err) { next(err); }
};
