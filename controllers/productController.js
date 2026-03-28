const Product = require("../models/Product");
const Shop    = require("../models/Shop");

/* ── GET /api/products ───────────────────────────────────────────────────── */
exports.getProducts = async (req, res, next) => {
  try {
    const { shop, category, search, minPrice, maxPrice, page = 1, limit = 20, sort = "-createdAt", featured } = req.query;

    const query = { isActive: true };
    if (shop)     query.shop     = shop;
    if (category) query.category = category;
    if (featured === "true") query.isFeatured = true;
    if (search) {
      const re = new RegExp(search.trim(), "i");
      query.$or = [{ name: re }, { brand: re }, { description: re }, { tags: re }];
    }
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .populate("shop", "name logo location category status")
      .sort(sort)
      .skip(skip)
      .limit(Number(limit));

    res.json({
      success: true, products, total,
      currentPage: Number(page),
      totalPages:  Math.ceil(total / Number(limit)),
    });
  } catch (err) { next(err); }
};

/* ── GET /api/products/my-products ──────────────────────────────────────── */
exports.getMyProducts = async (req, res, next) => {
  try {
    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) return res.status(404).json({ success: false, message: "You don't have a shop yet" });

    const products = await Product.find({ shop: shop._id }).sort("-createdAt");
    res.json({ success: true, products, total: products.length });
  } catch (err) { next(err); }
};

/* ── GET /api/products/:id ───────────────────────────────────────────────── */
exports.getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate("shop", "name logo location category status ratings totalRatings phone");

    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    const related = await Product.find({
      shop: product.shop._id,
      _id: { $ne: product._id },
      isActive: true,
    }).limit(8);

    res.json({ success: true, product, related });
  } catch (err) { next(err); }
};

/* ── POST /api/products ──────────────────────────────────────────────────── */
exports.createProduct = async (req, res, next) => {
  try {
    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) return res.status(404).json({ success: false, message: "You need to create a shop first" });

    if (shop.status !== "approved") {
      return res.status(403).json({ success: false, message: "Your shop is not approved yet. Please wait for admin approval before adding products." });
    }

    const { name, description, price, originalPrice, category, stock, brand, images, sku, specifications, tags, isFeatured, unit } = req.body;

    if (!name || !description || !price || !category) {
      return res.status(400).json({ success: false, message: "Name, description, price and category are required" });
    }
    if (Number(price) < 0) return res.status(400).json({ success: false, message: "Price cannot be negative" });
    if (Number(stock)  < 0) return res.status(400).json({ success: false, message: "Stock cannot be negative" });

    const product = await Product.create({
      name, description, price: Number(price),
      originalPrice: Number(originalPrice) || 0,
      category, stock: Number(stock) || 0,
      brand, images: images || [], sku, specifications, tags, isFeatured, unit,
      shop: shop._id,
    });

    await Shop.findByIdAndUpdate(shop._id, { $inc: { totalProducts: 1 } });
    await product.populate("shop", "name logo location");

    res.status(201).json({ success: true, product, message: "Product created successfully!" });
  } catch (err) { next(err); }
};

/* ── PUT /api/products/:id ───────────────────────────────────────────────── */
exports.updateProduct = async (req, res, next) => {
  try {
    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) return res.status(404).json({ success: false, message: "Shop not found" });

    const allowedUpdates = ["name","description","price","originalPrice","category","stock","brand","images","sku","specifications","tags","isFeatured","isActive","unit"];
    const update = {};
    allowedUpdates.forEach((f) => { if (req.body[f] !== undefined) update[f] = req.body[f]; });

    if (update.price)    update.price    = Number(update.price);
    if (update.stock)    update.stock    = Number(update.stock);
    if (update.originalPrice) update.originalPrice = Number(update.originalPrice);

    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, shop: shop._id },
      update,
      { new: true, runValidators: true }
    );

    if (!product) return res.status(404).json({ success: false, message: "Product not found or not in your shop" });
    res.json({ success: true, product, message: "Product updated!" });
  } catch (err) { next(err); }
};

/* ── DELETE /api/products/:id ────────────────────────────────────────────── */
exports.deleteProduct = async (req, res, next) => {
  try {
    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) return res.status(404).json({ success: false, message: "Shop not found" });

    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, shop: shop._id },
      { isActive: false },
      { new: true }
    );

    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    await Shop.findByIdAndUpdate(shop._id, { $inc: { totalProducts: -1 } });
    res.json({ success: true, message: "Product deleted successfully" });
  } catch (err) { next(err); }
};
