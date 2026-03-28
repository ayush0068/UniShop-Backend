/**
 * UNISHOP Seed Script
 * Run: node seed/seedData.js
 * Creates demo users, shops, and products
 */

const mongoose = require("mongoose");
const config   = require("../config/config");
const User     = require("../models/User");
const Shop     = require("../models/Shop");
const Product  = require("../models/Product");

const MONGO_URI = process.env.MONGO_URI || config.MONGO_URI;

const USERS = [
  { name: "Super Admin",  email: "admin@demo.com",  password: "demo1234", role: "admin" },
  { name: "Priya Sharma", email: "owner@demo.com",  password: "demo1234", role: "shopOwner" },
  { name: "Rahul Gupta",  email: "owner2@demo.com", password: "demo1234", role: "shopOwner" },
  { name: "Neha Kapoor",  email: "owner3@demo.com", password: "demo1234", role: "shopOwner" },
  { name: "Alex Kumar",   email: "user@demo.com",   password: "demo1234", role: "user",
    addresses: [{ label: "Home", street: "12 MG Road", city: "Mumbai", state: "Maharashtra", zipCode: "400001", phone: "9876543210", isDefault: true }] },
  { name: "Sara Singh",   email: "user2@demo.com",  password: "demo1234", role: "user" },
];

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅  Connected to MongoDB:", MONGO_URI);

    // Clear existing
    await Promise.all([User.deleteMany(), Shop.deleteMany(), Product.deleteMany()]);
    console.log("🧹  Cleared existing data\n");

    // Create users
    const users = await User.create(USERS);
    const [admin, owner1, owner2, owner3, user1] = users;
    console.log("👥  Users created:", users.map((u) => `${u.name} (${u.role})`).join(", "));

    // Create shops
    const shops = await Shop.create([
      {
        name: "TechWorld Electronics",
        description: "Your one-stop destination for the latest gadgets, smartphones, laptops, and accessories. We carry all major brands at competitive prices with genuine warranty.",
        owner: owner1._id, category: "electronics", status: "approved",
        location: { city: "Mumbai", state: "Maharashtra", address: "123 Tech Plaza, Andheri West", pincode: "400053" },
        phone: "+91 9876543201", email: "techworld@demo.com",
        ratings: 4.8, totalRatings: 142, totalProducts: 5,
        tags: ["gadgets", "smartphones", "laptops", "accessories", "apple", "samsung"],
        logo:   "https://images.unsplash.com/photo-1518770660439-4636190af475?w=100&q=80",
        banner: "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=1200&q=80",
      },
      {
        name: "FashionHub",
        description: "Curated fashion collections for every style and occasion — from traditional ethnic wear to modern streetwear. Quality fabrics, latest trends, best prices.",
        owner: owner2._id, category: "clothing", status: "approved",
        location: { city: "Delhi", state: "Delhi", address: "45 Connaught Place, Central Delhi", pincode: "110001" },
        phone: "+91 9876543202", email: "fashionhub@demo.com",
        ratings: 4.6, totalRatings: 89, totalProducts: 4,
        tags: ["fashion", "clothing", "saree", "ethnic", "streetwear", "casual"],
        logo:   "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=100&q=80",
        banner: "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=1200&q=80",
      },
      {
        name: "FreshMart Grocery",
        description: "Farm-fresh produce, daily essentials, organic items and international food products delivered to your doorstep within hours.",
        owner: owner3._id, category: "grocery", status: "approved",
        location: { city: "Bengaluru", state: "Karnataka", address: "78 Koramangala Block 4", pincode: "560034" },
        phone: "+91 9876543203", email: "freshmart@demo.com",
        ratings: 4.7, totalRatings: 214, totalProducts: 4,
        tags: ["grocery", "organic", "fresh", "vegetables", "fruits", "dairy"],
        logo:   "https://images.unsplash.com/photo-1542838132-92c53300491e?w=100&q=80",
        banner: "https://images.unsplash.com/photo-1506617564039-2f3b650b7010?w=1200&q=80",
      },
      {
        name: "BookNook",
        description: "2000+ titles across fiction, non-fiction, academics, and self-help. Rare finds, bestsellers, and collector editions.",
        owner: owner1._id, category: "books", status: "pending",
        location: { city: "Pune", state: "Maharashtra", address: "12 FC Road, Shivajinagar", pincode: "411005" },
        phone: "+91 9876543204",
        ratings: 0, totalRatings: 0, totalProducts: 0,
        tags: ["books", "fiction", "academics", "self-help"],
      },
    ]);

    const [shopTech, shopFashion, shopGrocery] = shops;
    console.log("🏪  Shops created:", shops.map((s) => `${s.name} (${s.status})`).join(", "));

    // Create products
    const products = await Product.create([
      /* TechWorld */
      {
        name: "Apple iPhone 15 Pro Max 256GB",
        description:
          "The most powerful iPhone ever. Features the titanium design, A17 Pro chip, 48MP main camera with 5x optical zoom, and USB-C connectivity. Available in Natural Titanium.",
        shop: shopTech._id,
        price: 159900,
        originalPrice: 169900,
        category: "electronics",
        brand: "Apple",
        stock: 25,
        ratings: 4.9,
        totalRatings: 48,
        isFeatured: true,
        images: [
          "https://images.unsplash.com/photo-1696446702183-cbd5df22e83b?w=600&q=80",
          "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=600&q=80",
        ],
        specifications: {
          Display: "6.7-inch Super Retina XDR",
          Processor: "A17 Pro",
          Storage: "256GB",
          Camera: "48MP + 12MP + 12MP",
          Battery: "4422mAh",
        },
        tags: ["iphone", "apple", "smartphone", "5g"],
      },
      {
        name: "Samsung Galaxy S24 Ultra",
        description:
          "Flagship Android with 200MP camera, built-in S Pen, 12GB RAM, Snapdragon 8 Gen 3 and 5000mAh battery. Perfect for power users.",
        shop: shopTech._id,
        price: 129999,
        originalPrice: 139999,
        category: "electronics",
        brand: "Samsung",
        stock: 18,
        ratings: 4.7,
        totalRatings: 35,
        images: [
          "https://images.unsplash.com/photo-1610792516307-ea5341d9f5fc?w=600&q=80",
        ],
        specifications: {
          Display: "6.8-inch QHD+ AMOLED",
          Processor: "Snapdragon 8 Gen 3",
          RAM: "12GB",
          Camera: "200MP",
          Battery: "5000mAh",
        },
        tags: ["samsung", "android", "s-pen"],
      },
      {
        name: "Sony WH-1000XM5 Headphones",
        description:
          "Industry-leading noise cancellation with 8 microphones, 30-hour battery, multipoint connection, and premium audio quality. Best-in-class ANC headphones.",
        shop: shopTech._id,
        price: 26990,
        originalPrice: 34990,
        category: "electronics",
        brand: "Sony",
        stock: 40,
        ratings: 4.8,
        totalRatings: 62,
        images: [
          "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=600&q=80",
        ],
        specifications: {
          Type: "Over-ear",
          ANC: "Yes",
          Battery: "30 hours",
          Connectivity: "Bluetooth 5.2, USB-C",
        },
        tags: ["headphones", "noise-cancellation", "wireless"],
      },
      {
        name: "Apple MacBook Pro 14-inch M3",
        description:
          "Supercharged by M3 Pro or M3 Max chip. 14-inch Liquid Retina XDR display, up to 18 hours of battery life, and incredible performance for professionals.",
        shop: shopTech._id,
        price: 199900,
        originalPrice: 214900,
        category: "electronics",
        brand: "Apple",
        stock: 10,
        ratings: 4.9,
        totalRatings: 28,
        isFeatured: true,
        images: [
          "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80",
        ],
        specifications: {
          Chip: "M3 Pro",
          Memory: "18GB Unified",
          Storage: "512GB SSD",
          Display: "14.2 Liquid Retina XDR",
          Battery: "18 hours",
        },
        tags: ["macbook", "apple", "laptop", "m3"],
      },
      {
        name: "OnePlus Nord CE3 5G",
        description:
          "Affordable flagship with Snapdragon 782G, 8GB RAM, 108MP camera, 67W SUPERVOOC charging and sleek design.",
        shop: shopTech._id,
        price: 26999,
        originalPrice: 29999,
        category: "electronics",
        brand: "OnePlus",
        stock: 50,
        ratings: 4.4,
        totalRatings: 19,
        images: [
          "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&q=80",
        ],
        tags: ["oneplus", "android", "5g", "budget"],
      },

      /* FashionHub */
      {
        name: "Banarasi Pure Silk Saree",
        description:
          "Authentic Banarasi pure silk saree with intricate zari work and traditional motifs. Handwoven by skilled artisans. Perfect for weddings, festivals, and special occasions.",
        shop: shopFashion._id,
        price: 8999,
        originalPrice: 14000,
        category: "clothing",
        brand: "Varanasi Weavers",
        stock: 15,
        ratings: 4.8,
        totalRatings: 22,
        images: [
          "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600&q=80",
        ],
        specifications: {
          Fabric: "Pure Silk",
          Occasion: "Wedding / Festival",
          Pattern: "Zari Brocade",
          "Saree Length": "6.3 meters",
        },
      },
      {
        name: "Men Premium Linen Shirt",
        description:
          "Breathable 100% pure linen shirt with button-down collar. Perfect for summer outings, casual Fridays, and vacations. Machine washable.",
        shop: shopFashion._id,
        price: 1299,
        originalPrice: 1999,
        category: "clothing",
        brand: "FashionHub",
        stock: 60,
        ratings: 4.5,
        totalRatings: 18,
        images: [
          "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600&q=80",
        ],
        specifications: {
          Fabric: "100% Linen",
          Fit: "Regular",
          Collar: "Button-down",
          Care: "Machine wash cold",
        },
        tags: ["shirt", "linen", "men", "casual", "summer"],
      },
      {
        name: "Women Anarkali Kurta Set",
        description:
          "Elegant floor-length Anarkali kurta with palazzo pants and dupatta. Georgette fabric with embroidery detailing.",
        shop: shopFashion._id,
        price: 2499,
        originalPrice: 3999,
        category: "clothing",
        brand: "FashionHub",
        stock: 30,
        ratings: 4.6,
        totalRatings: 14,
        images: [
          "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=600&q=80",
        ],
        tags: ["kurta", "ethnic", "women", "anarkali", "festive"],
      },
      {
        name: "Nike Air Force 1 '07",
        description:
          "Classic, clean, and timeless. The Nike Air Force 1 features full-grain leather upper, Air-Sole unit and durable rubber outsole.",
        shop: shopFashion._id,
        price: 7495,
        originalPrice: 8995,
        category: "clothing",
        brand: "Nike",
        stock: 22,
        ratings: 4.7,
        totalRatings: 31,
        images: [
          "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80",
        ],
        tags: ["shoes", "nike", "sneakers", "casual"],
      },

      /* FreshMart */
      {
        name: "Organic Fruit Basket (3kg)",
        description:
          "Fresh seasonal organic fruits sourced directly from certified farms. Includes apples, bananas, oranges, and mangoes. No pesticides, 100% natural.",
        shop: shopGrocery._id,
        price: 499,
        originalPrice: 649,
        category: "grocery",
        brand: "FreshMart Organic",
        stock: 80,
        ratings: 4.7,
        totalRatings: 43,
        images: [
          "https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=600&q=80",
        ],
        tags: ["organic", "fruits", "fresh", "healthy"],
      },
      {
        name: "Tata Gold Tea 500g",
        description:
          "Premium Assam blend black tea. Bold, brisk taste with a bright reddish cup colour. Perfect for a refreshing morning chai.",
        shop: shopGrocery._id,
        price: 249,
        originalPrice: 299,
        category: "grocery",
        brand: "Tata",
        stock: 200,
        ratings: 4.8,
        totalRatings: 87,
        images: [
          "https://images.unsplash.com/photo-1563822249366-3efb23b8e0c9?w=600&q=80",
        ],
        tags: ["tea", "assam", "tata", "daily"],
      },
      {
        name: "Amul Fresh Paneer 500g",
        description:
          "Fresh, soft and creamy paneer made from pasteurised cow milk. Perfect for making paneer butter masala, palak paneer, or tikka.",
        shop: shopGrocery._id,
        price: 120,
        originalPrice: 130,
        category: "grocery",
        brand: "Amul",
        stock: 50,
        ratings: 4.6,
        totalRatings: 29,
        images: [
          "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=600&q=80",
        ],
        tags: ["paneer", "dairy", "amul", "protein"],
      },
      {
        name: "Basmati Rice Premium 5kg",
        description:
          "Long-grain aged basmati rice with natural aroma. Perfect for biryani, pulao, and kheer. Each grain cooks individually without sticking.",
        shop: shopGrocery._id,
        price: 399,
        originalPrice: 450,
        category: "grocery",
        brand: "India Gate",
        stock: 100,
        ratings: 4.9,
        totalRatings: 52,
        images: [
          "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&q=80",
        ],
        tags: ["rice", "basmati", "biryani", "india-gate"],
      },
    ]);

    console.log(`📦  Products created: ${products.length} products across 3 shops\n`);

    console.log("═".repeat(55));
    console.log("✅  Seed completed successfully!\n");
    console.log("🔑  Demo Login Credentials:");
    console.log("─".repeat(45));
    console.log(`   Admin:       admin@demo.com  / demo1234`);
    console.log(`   Shop Owner:  owner@demo.com  / demo1234`);
    console.log(`   Shop Owner2: owner2@demo.com / demo1234`);
    console.log(`   User:        user@demo.com   / demo1234`);
    console.log("═".repeat(55));

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("❌  Seed failed:", err.message);
    console.error(err);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seed();
