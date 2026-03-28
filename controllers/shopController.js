const Shop    = require("../models/Shop");
const Product = require("../models/Product");
const Order   = require("../models/Order");

/* ── GET /api/shops ──────────────────────────────────────────────────────── */
exports.getShops = async (req, res, next) => {
  try {
    const { category, city, search, page = 1, limit = 12, sort = "-createdAt", status } = req.query;

    const query = { isActive: true };

    /* Admin can query all statuses; public only sees approved */
    if (req.user && req.user.role === "admin" && status) {
      query.status = status;
    } else {
      query.status = "approved";
    }

    if (category && category !== "all") query.category = category;
    if (city)   query["location.city"] = new RegExp(city.trim(), "i");
    if (search) {
      const re = new RegExp(search.trim(), "i");
      query.$or = [{ name: re }, { description: re }, { tags: re }];
    }

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await Shop.countDocuments(query);
    const shops = await Shop.find(query)
      .populate("owner", "name avatar email")
      .sort(sort)
      .skip(skip)
      .limit(Number(limit))
      .lean();

    res.json({
      success: true,
      shops,
      total,
      currentPage:  Number(page),
      totalPages:   Math.ceil(total / Number(limit)),
      hasNextPage:  Number(page) * Number(limit) < total,
      hasPrevPage:  Number(page) > 1,
    });
  } catch (err) { next(err); }
};

/* ── GET /api/shops/my-shop ──────────────────────────────────────────────── */
exports.getMyShop = async (req, res, next) => {
  try {
    const shop = await Shop.findOne({ owner: req.user._id }).populate("owner", "name email");
    if (!shop) return res.status(404).json({ success: false, message: "You don't have a shop yet. Create one to get started!" });
    res.json({ success: true, shop });
  } catch (err) { next(err); }
};

/* ── GET /api/shops/cities ───────────────────────────────────────────────── */
exports.getCities = async (req, res, next) => {
  try {
    const cities = await Shop.distinct("location.city", { status: "approved", isActive: true });
    res.json({ success: true, cities: cities.filter(Boolean).sort() });
  } catch (err) { next(err); }
};

/* ── GET /api/shops/search/suggestions ──────────────────────────────────── */
exports.getSearchSuggestions = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) return res.json({ success: true, suggestions: { shops: [], products: [] } });

    const re = new RegExp(q.trim(), "i");
    const [shops, products] = await Promise.all([
      Shop.find({ name: re, status: "approved" }, { name: 1, category: 1, logo: 1, location: 1 }).limit(5),
      Product.find({ name: re, isActive: true }, { name: 1, price: 1, images: 1 }).limit(5),
    ]);

    res.json({ success: true, suggestions: { shops, products } });
  } catch (err) { next(err); }
};

/* ── GET /api/shops/:id ──────────────────────────────────────────────────── */
exports.getShop = async (req, res, next) => {
  try {
    const shop = await Shop.findById(req.params.id).populate("owner", "name email avatar phone");
    if (!shop) return res.status(404).json({ success: false, message: "Shop not found" });

    const { category: pCat, search: pSearch, sort: pSort = "-createdAt", page = 1, limit = 20 } = req.query;

    const pQuery = { shop: shop._id, isActive: true };
    if (pCat)    pQuery.category = pCat;
    if (pSearch) pQuery.$or = [{ name: new RegExp(pSearch, "i") }, { description: new RegExp(pSearch, "i") }];

    const [products, totalProducts] = await Promise.all([
      Product.find(pQuery).sort(pSort).limit(Number(limit)).skip((Number(page) - 1) * Number(limit)),
      Product.countDocuments(pQuery),
    ]);

    res.json({ success: true, shop, products, totalProducts });
  } catch (err) { next(err); }
};

/* ── POST /api/shops ─────────────────────────────────────────────────────── */
exports.createShop = async (req, res, next) => {
  try {
    const existing = await Shop.findOne({ owner: req.user._id });
    if (existing) {
      return res.status(400).json({ success: false, message: "You already have a shop registered. You can only manage one shop." });
    }

    const { name, description, category, phone, email, location, tags, logo, banner, workingHours } = req.body;

    if (!name || !description || !category || !location?.city || !location?.state || !location?.address) {
      return res.status(400).json({ success: false, message: "Name, description, category, city, state and address are required" });
    }

    const shop = await Shop.create({
      name, description, category, phone, email, location, tags, logo, banner, workingHours,
      owner: req.user._id,
      status: "pending",
    });

    await shop.populate("owner", "name email");
    res.status(201).json({ success: true, shop, message: "Shop registered successfully! It will go live after admin approval. ⏳" });
  } catch (err) { next(err); }
};

/* ── PUT /api/shops/:id ──────────────────────────────────────────────────── */
exports.updateShop = async (req, res, next) => {
  try {
    /* Prevent owner from changing their own status */
    const safeFields = ["name","description","phone","email","location","tags","logo","banner","workingHours","socialLinks"];
    const update = {};
    safeFields.forEach((f) => { if (req.body[f] !== undefined) update[f] = req.body[f]; });

    const shop = await Shop.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      update,
      { new: true, runValidators: true }
    );

    if (!shop) return res.status(404).json({ success: false, message: "Shop not found or you are not the owner" });
    res.json({ success: true, shop, message: "Shop updated successfully!" });
  } catch (err) { next(err); }
};
