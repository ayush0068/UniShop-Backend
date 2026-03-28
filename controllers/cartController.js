const Cart    = require("../models/Cart");
const Product = require("../models/Product");

/* helper – populate cart items fully */
const populateCart = (cart) =>
  cart.populate({
    path: "items.product",
    select: "name price originalPrice images stock brand isActive shop",
    populate: { path: "shop", select: "name logo status isActive" },
  });

/* helper – compute totals */
const computeTotals = (items) => {
  const activeItems = items.filter((i) => i.product && i.product.isActive);
  const total     = activeItems.reduce((s, i) => s + (i.product.price || 0) * i.quantity, 0);
  const itemCount = activeItems.reduce((s, i) => s + i.quantity, 0);
  return { total, itemCount };
};

/* ── GET /api/cart ───────────────────────────────────────────────────────── */
exports.getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.json({ success: true, cart: { items: [] }, total: 0, itemCount: 0 });

    await populateCart(cart);

    /* Remove stale / deleted products */
    const before = cart.items.length;
    cart.items = cart.items.filter((i) => i.product && i.product.isActive);
    if (cart.items.length !== before) await cart.save();

    res.json({ success: true, cart, ...computeTotals(cart.items) });
  } catch (err) { next(err); }
};

/* ── POST /api/cart/add ──────────────────────────────────────────────────── */
exports.addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;

    if (!productId) return res.status(400).json({ success: false, message: "Product ID is required" });
    const qty = Math.max(1, parseInt(quantity));

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: "Product not found or no longer available" });
    }
    if (product.stock === 0) {
      return res.status(400).json({ success: false, message: `${product.name} is out of stock` });
    }

    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      if (qty > product.stock) {
        return res.status(400).json({ success: false, message: `Only ${product.stock} unit(s) available` });
      }
      cart = await Cart.create({ user: req.user._id, items: [{ product: productId, shop: product.shop, quantity: qty }] });
    } else {
      const existing = cart.items.find((i) => i.product.toString() === productId);

      if (existing) {
        const newQty = existing.quantity + qty;
        if (newQty > product.stock) {
          return res.status(400).json({ success: false, message: `Only ${product.stock} unit(s) available (${existing.quantity} already in cart)` });
        }
        existing.quantity = newQty;
      } else {
        if (qty > product.stock) {
          return res.status(400).json({ success: false, message: `Only ${product.stock} unit(s) available` });
        }
        cart.items.push({ product: productId, shop: product.shop, quantity: qty });
      }
      await cart.save();
    }

    await populateCart(cart);
    res.json({ success: true, cart, ...computeTotals(cart.items), message: "Added to cart! 🛒" });
  } catch (err) { next(err); }
};

/* ── PUT /api/cart/item/:itemId ──────────────────────────────────────────── */
exports.updateCartItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    if (quantity === undefined) return res.status(400).json({ success: false, message: "Quantity is required" });

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ success: false, message: "Cart not found" });

    const item = cart.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ success: false, message: "Item not found in cart" });

    if (Number(quantity) <= 0) {
      cart.items.pull(req.params.itemId);
    } else {
      /* Validate stock */
      const product = await Product.findById(item.product);
      if (product && Number(quantity) > product.stock) {
        return res.status(400).json({ success: false, message: `Only ${product.stock} unit(s) available` });
      }
      item.quantity = Number(quantity);
    }

    await cart.save();
    await populateCart(cart);
    res.json({ success: true, cart, ...computeTotals(cart.items), message: "Cart updated" });
  } catch (err) { next(err); }
};

/* ── DELETE /api/cart/remove/:productId ──────────────────────────────────── */
exports.removeFromCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ success: false, message: "Cart not found" });

    const before = cart.items.length;
    cart.items = cart.items.filter((i) => i.product.toString() !== req.params.productId);

    if (cart.items.length === before) {
      return res.status(404).json({ success: false, message: "Item not found in cart" });
    }

    await cart.save();
    await populateCart(cart);
    res.json({ success: true, cart, ...computeTotals(cart.items), message: "Item removed from cart" });
  } catch (err) { next(err); }
};

/* ── DELETE /api/cart/clear ──────────────────────────────────────────────── */
exports.clearCart = async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] }, { upsert: true });
    res.json({ success: true, cart: { items: [] }, total: 0, itemCount: 0, message: "Cart cleared" });
  } catch (err) { next(err); }
};
