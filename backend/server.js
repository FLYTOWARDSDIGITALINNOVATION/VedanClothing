// server.js
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const jwt = require("jsonwebtoken");
require("dotenv").config();
const Razorpay = require("razorpay");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder",
  key_secret: process.env.RAZORPAY_KEY_SECRET || "placeholder_secret",
});


const app = express();
const fs = require("fs");
if (!fs.existsSync("uploads")) {
  fs.mkdirSync("uploads");
}
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads"));

/* ================= MONGODB ================= */
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

/* ================= SCHEMAS ================= */

// USER
const addressSchema = new mongoose.Schema({
  label: String,
  address: String,
  isDefault: Boolean,
});

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  passwordResetTokenHash: String,
  passwordResetExpires: Date,
  isAdmin: { type: Boolean, default: false },
  addresses: [addressSchema],
});

const User = mongoose.model("User", userSchema);

// CATEGORY
const categorySchema = new mongoose.Schema({
  name: { type: String, unique: true, required: true, trim: true },
  image: { type: String, default: "" },
});
const Category = mongoose.model("Category", categorySchema);

// PRODUCT
const productSchema = new mongoose.Schema({
  name: String,
  category: String,
  price: Number,
  baseColor: { type: String, default: "" },
  materialComposition: { type: String, default: "" },
  description: String,
  image: String,
  variants: [{
    size: { type: String, default: "" },
    color: { type: String, default: "" },
    stock: { type: Number, default: 0 },
    image: { type: String, default: "" },
  }],
  taxPercentage: { type: Number, default: 0 },
  averageRating: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
});
const Product = mongoose.model("Product", productSchema);

// ORDER
const orderSchema = new mongoose.Schema({
  productName: String,
  productId: String,
  size: String,
  color: String,
  quantity: Number,
  price: Number,
  userEmail: String,
  userName: String,
  status: { type: String, default: "Ordered" },
  shippingAddress: {
    firstName: String,
    lastName: String,
    email: String,
    phone: String,
    address: String,
  },
  createdAt: { type: Date, default: Date.now },
});

orderSchema.index({ createdAt: -1 });
const Order = mongoose.model("Order", orderSchema);

// CART
const cartSchema = new mongoose.Schema({
  userEmail: String,
  productId: String,
  name: String,
  unitPrice: Number,
  price: Number,
  img: String,
  size: String,
  color: String,
  variantKey: { type: String, default: "" },
  taxPercentage: { type: Number, default: 0 },
  qty: { type: Number, default: 1 },
});
const Cart = mongoose.model("Cart", cartSchema);

// WISHLIST
const wishlistSchema = new mongoose.Schema({
  userEmail: String,
  productId: String,
  name: String,
  price: Number,
  image: String,
});
const Wishlist = mongoose.model("Wishlist", wishlistSchema);

// REVIEW
const reviewSchema = new mongoose.Schema({
  productId: String,
  userEmail: String,
  userName: String,
  rating: Number,
  comment: String,
  images: [String],
  createdAt: { type: Date, default: Date.now },
});
const Review = mongoose.model("Review", reviewSchema);

// SETTINGS
const settingsSchema = new mongoose.Schema({
  shippingAmount: { type: Number, default: 0 },
  whatsappNumber: { type: String, default: "" },
});
const Settings = mongoose.model("Settings", settingsSchema);

// CUSTOMER SUPPORT
// CUSTOMER SUPPORT CHAT
const messageSchema = new mongoose.Schema({
  sender: { type: String, enum: ["user", "admin"] },
  text: String,
  image: String,
  timestamp: { type: Date, default: Date.now },
});

const supportSchema = new mongoose.Schema({
  userEmail: String,
  userName: String,
  subject: String, // First message snippet
  messages: [messageSchema],
  lastUpdated: { type: Date, default: Date.now },
});
const Support = mongoose.model("Support", supportSchema);

/* ================= IMAGE UPLOAD ================= */
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) =>
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${path.extname(file.originalname)}`),
});
const upload = multer({ storage });
const categoryImageUpload = (req, res, next) => {
  upload.single("image")(req, res, (error) => {
    if (error) {
      const status = error instanceof multer.MulterError ? 400 : 500;
      return res.status(status).json({ message: `Category image upload failed: ${error.message}` });
    }
    next();
  });
};
const productImageUpload = (req, res, next) => {
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "variantImages", maxCount: 100 },
  ])(req, res, (error) => {
    if (error) {
      const status = error instanceof multer.MulterError ? 400 : 500;
      return res.status(status).json({ message: `Product image upload failed: ${error.message}` });
    }
    next();
  });
};

const variantKeyFor = (size = "", color = "") =>
  size || color ? JSON.stringify([size || "", color || ""]) : "";

const variantImageFor = (variants, size = "", color = "") => {
  const selected = variants.find((variant) =>
    variant.size === size && variant.color === color
  );
  if (selected?.image) return selected.image;
  if (!color) return "";
  return variants.find((variant) =>
    variant.color.toLowerCase() === color.toLowerCase() && variant.image
  )?.image || "";
};

const parseProductVariants = (value) => {
  if (value === undefined) return undefined;
  const variants = typeof value === "string" ? JSON.parse(value) : value;
  if (!Array.isArray(variants)) throw new Error("Variants must be an array");

  const seen = new Set();
  return variants.map((variant) => {
    const size = String(variant.size || "").trim();
    const color = String(variant.color || "").trim();
    const stock = Number(variant.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      throw new Error("Variant stock must be a non-negative whole number");
    }
    const key = variantKeyFor(size.toLowerCase(), color.toLowerCase());
    if (seen.has(key)) throw new Error("Size and color combinations must be unique");
    seen.add(key);
    return { size, color, stock, image: String(variant.image || "") };
  });
};

const applyVariantImageUploads = (variants, req) => {
  const files = req.files?.variantImages || [];
  let indexes = [];
  try {
    indexes = JSON.parse(req.body.variantImageIndexes || "[]");
  } catch {
    throw new Error("Invalid variant image indexes");
  }
  if (
    !Array.isArray(indexes) ||
    indexes.length !== files.length ||
    indexes.some((index) => !Number.isInteger(Number(index)) ||
      Number(index) < 0 || Number(index) >= variants.length) ||
    new Set(indexes.map(Number)).size !== indexes.length
  ) {
    throw new Error("Variant images do not match the selected variants");
  }

  const imageByIndex = new Map(indexes.map((index, fileIndex) => [
    Number(index),
    `/uploads/${files[fileIndex].filename}`,
  ]));
  return variants.map((variant, index) => ({
    ...variant,
    ...(imageByIndex.has(index) ? { image: imageByIndex.get(index) } : {}),
  }));
};

const cartVariantFilter = (variantKey) => variantKey
  ? { variantKey }
  : { $or: [{ variantKey: "" }, { variantKey: { $exists: false } }] };

/* ================= AUTH ================= */
const verifyAdmin = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "No token" });
    const decoded = jwt.verify(token, "SECRET_KEY");
    if (!decoded.isAdmin) return res.status(403).json({ message: "Admin only" });
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

// ... (Existing Login/Signup routes remain unchanged) ...

/* ================= SUPPORT CHAT ================= */

// START NEW CHAT (USER)
app.post("/support/start", upload.single("image"), async (req, res) => {
  try {
    const { userEmail, userName, message } = req.body;
    const initialMessage = {
      sender: "user",
      text: message,
      image: req.file ? `/uploads/${req.file.filename}` : "",
    };

    const support = await Support.create({
      userEmail,
      userName,
      subject: message.substring(0, 50) + (message.length > 50 ? "..." : ""),
      messages: [initialMessage],
    });
    res.json(support);
  } catch (err) {
    res.status(500).json({ message: "Failed to start chat" });
  }
});

// GET USER CHATS
app.get("/support/user/:email", async (req, res) => {
  try {
    const chats = await Support.find({ userEmail: req.params.email }).sort({ lastUpdated: -1 });
    res.json(chats);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch chats" });
  }
});

// GET ALL CHATS (ADMIN)
app.get("/support/admin", verifyAdmin, async (req, res) => {
  try {
    const chats = await Support.find().sort({ lastUpdated: -1 });
    res.json(chats);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch chats" });
  }
});

// SEND MESSAGE (BOTH USER & ADMIN)
app.put("/support/:id/message", upload.single("image"), async (req, res) => {
  try {
    const { sender, text } = req.body; // sender: 'user' or 'admin'
    const newMessage = {
      sender,
      text,
      image: req.file ? `/uploads/${req.file.filename}` : "",
    };

    await Support.findByIdAndUpdate(req.params.id, {
      $push: { messages: newMessage },
      lastUpdated: new Date(),
    });

    res.json(newMessage);
  } catch (err) {
    res.status(500).json({ message: "Failed to send message" });
  }
});

// DELETE CHAT (ADMIN)
app.delete("/admin/support/:id", verifyAdmin, async (req, res) => {
  try {
    await Support.findByIdAndDelete(req.params.id);
    res.json({ message: "Chat deleted" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete chat" });
  }
});

/* ================= SERVER ================= */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// SIGNUP
app.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const hashed = await bcrypt.hash(password, 10);
    await User.create({ name, email, password: hashed });
    res.json({ message: "Signup successful" });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "Email already exists" });
    }
    console.error("Signup Error:", err);
    res.status(500).json({ message: "Signup failed" });
  }
});

// LOGIN
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: "Invalid credentials" });

    const token = jwt.sign(
      { id: user._id, isAdmin: user.isAdmin },
      "SECRET_KEY",
      { expiresIn: "1d" }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isAdmin: user.isAdmin,
      },
    });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ message: "Login failed" });
  }
});

// REQUEST PASSWORD RESET
app.post("/password/forgot", async (req, res) => {
  const email = String(req.body.email || "").trim();
  if (!email) {
    return res.status(400).json({ message: "Email address is required" });
  }

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = Number(process.env.SMTP_PORT);
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpFrom = process.env.SMTP_FROM || smtpUser;
  const frontendUrl = process.env.FRONTEND_URL;
  if (!smtpHost || !smtpPort || !smtpUser || !smtpPass || !smtpFrom || !frontendUrl) {
    return res.status(503).json({ message: "Password reset email is not configured. Please contact support." });
  }

  try {
    const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const user = await User.findOne({ email: new RegExp(`^${escapedEmail}$`, "i") });
    if (!user) {
      return res.json({ message: "If an account exists for that email, a password reset link has been sent." });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    user.passwordResetTokenHash = crypto.createHash("sha256").update(resetToken).digest("hex");
    user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    const resetUrl = new URL("/reset-password", frontendUrl);
    resetUrl.searchParams.set("token", resetToken);
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });

    try {
      await transporter.sendMail({
        from: smtpFrom,
        to: user.email,
        subject: "Reset your VEDAN password",
        text: `Use this link to reset your VEDAN password. It expires in 30 minutes:\n\n${resetUrl.toString()}`,
      });
    } catch (error) {
      user.passwordResetTokenHash = undefined;
      user.passwordResetExpires = undefined;
      await user.save();
      throw error;
    }

    res.json({ message: "If an account exists for that email, a password reset link has been sent." });
  } catch (err) {
    console.error("Password reset email error:", err);
    res.status(500).json({ message: "Unable to send a password reset email. Please try again later." });
  }
});

// RESET PASSWORD WITH A SINGLE-USE EMAIL TOKEN
app.post("/password/reset", async (req, res) => {
  try {
    const token = String(req.body.token || "");
    const newPassword = String(req.body.newPassword || "");
    if (!token || !newPassword) {
      return res.status(400).json({ message: "Reset token and new password are required" });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters long" });
    }

    const passwordResetTokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const password = await bcrypt.hash(newPassword, 10);
    const user = await User.findOneAndUpdate(
      { passwordResetTokenHash, passwordResetExpires: { $gt: new Date() } },
      {
        $set: { password },
        $unset: { passwordResetTokenHash: 1, passwordResetExpires: 1 },
      },
      { new: true }
    );
    if (!user) {
      return res.status(400).json({ message: "This password reset link is invalid or has expired" });
    }

    res.json({ message: "Password updated. You can now sign in." });
  } catch (err) {
    console.error("Password reset error:", err);
    res.status(500).json({ message: "Failed to reset password" });
  }
});

// UPDATE PASSWORD (AUTHENTICATED USER)
app.put("/user/update-password", async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res.status(401).json({ message: "Please log in again to update your password" });
    }
    const decoded = jwt.verify(token, "SECRET_KEY");
    const newPassword = String(req.body.newPassword || "");
    if (!newPassword) {
      return res.status(400).json({ message: "New password is required" });
    }
    const hashed = await bcrypt.hash(newPassword, 10);
    const updatedUser = await User.findByIdAndUpdate(decoded.id, { password: hashed });
    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ message: "Password updated" });
  } catch (err) {
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Session expired. Please log in again." });
    }
    res.status(500).json({ message: "Failed to update password" });
  }
});

/* ================= CART ================= */

app.get("/cart/:email", async (req, res) => {
  try {
    const cart = await Cart.find({ userEmail: req.params.email });
    res.json(cart);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch cart" });
  }
});

app.post("/cart", async (req, res) => {
  try {
    const { userEmail, productId, size = "", color = "" } = req.body;
    const qty = Number(req.body.qty);
    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ message: "Quantity must be a positive whole number" });
    }
    const variantKey = variantKeyFor(size, color);
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const variant = product.variants.find((entry) =>
      entry.size === size && entry.color === color
    );
    if (product.variants.length && !variant) {
      return res.status(400).json({ message: "Selected size and color are unavailable" });
    }

    let item = await Cart.findOne({ userEmail, productId, ...cartVariantFilter(variantKey) });
    if (variant && (item?.qty || 0) + qty > variant.stock) {
      return res.status(400).json({ message: "Requested quantity exceeds available stock" });
    }
    const productDetails = {
      name: product.name,
      price: product.price,
      unitPrice: product.price,
      img: color.toLowerCase() === (product.baseColor || "").trim().toLowerCase()
        ? product.image
        : variantImageFor(product.variants, size, color) || product.image,
      taxPercentage: product.taxPercentage || 0,
    };
    if (item) {
      item.qty += qty;
      Object.assign(item, productDetails);
      await item.save();
    } else {
      item = await Cart.create({
        userEmail, productId, ...productDetails, qty, size, color, variantKey,
      });
    }
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: "Failed to add to cart" });
  }
});

app.post("/cart/update-qty", async (req, res) => {
  try {
    const { userEmail, productId, qty, variantKey = "" } = req.body;
    const item = await Cart.findOne({ userEmail, productId, ...cartVariantFilter(variantKey) });
    if (!item) return res.status(404).json({ message: "Cart item not found" });
    const product = await Product.findById(productId);
    const variant = product?.variants.find((entry) =>
      entry.size === (item.size || "") && entry.color === (item.color || "")
    );
    if (!Number.isInteger(Number(qty)) || Number(qty) < 1 ||
        (variant && Number(qty) > variant.stock)) {
      return res.status(400).json({ message: "Requested quantity exceeds available stock" });
    }
    item.qty = Number(qty);
    await item.save();
    res.json({ message: "Quantity updated" });
  } catch (err) {
    res.status(500).json({ message: "Failed to update quantity" });
  }
});

app.delete("/cart/:email/:productId", async (req, res) => {
  try {
    const variantKey = req.query.variantKey || "";
    await Cart.findOneAndDelete({
      userEmail: req.params.email,
      productId: req.params.productId,
      ...cartVariantFilter(variantKey),
    });
    res.json({ message: "Item removed from cart" });
  } catch (err) {
    res.status(500).json({ message: "Failed to remove from cart" });
  }
});

// CLEAR ENTIRE CART
app.delete("/cart/:email", async (req, res) => {
  try {
    await Cart.deleteMany({ userEmail: req.params.email });
    res.json({ message: "Cart cleared successfully" });
  } catch (err) {
    res.status(500).json({ message: "Failed to clear cart" });
  }
});

/* ================= ADMIN ================= */

// CATEGORY
app.post("/admin/category", verifyAdmin, categoryImageUpload, async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    if (!name) {
      return res.status(400).json({ message: "Category name is required" });
    }
    const image = req.file
      ? `/uploads/${req.file.filename}`
      : String(req.body.image || "").trim();
    const category = await Category.create({ name, image });
    res.json(category);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "Category already exists" });
    }
    res.status(500).json({ message: "Failed to create category" });
  }
});

app.put("/admin/category/:id", verifyAdmin, categoryImageUpload, async (req, res) => {
  try {
    const existing = await Category.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: "Category not found" });
    }

    const name = req.body.name !== undefined
      ? String(req.body.name).trim()
      : existing.name;
    if (!name) {
      return res.status(400).json({ message: "Category name is required" });
    }

    const updateData = { name };
    if (req.file) {
      updateData.image = `/uploads/${req.file.filename}`;
    } else if (req.body.removeImage === "true") {
      updateData.image = "";
    }

    const updated = await Category.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (existing.name !== name) {
      const escapedOld = existing.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      await Product.updateMany(
        { category: { $regex: new RegExp(`^${escapedOld}$`, "i") } },
        { category: name }
      );
    }

    res.json(updated);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "Category already exists" });
    }
    res.status(500).json({ message: "Failed to update category" });
  }
});

app.delete("/admin/category/:id", verifyAdmin, async (req, res) => {
  try {
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Category not found" });
    }
    res.json({ message: "Category deleted" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete category" });
  }
});

app.get("/categories", async (req, res) => {
  try {
    res.json(await Category.find());
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch categories" });
  }
});

app.get("/admin/customers", verifyAdmin, async (req, res) => {
  try {
    const customers = await User.find({ isAdmin: { $ne: true } })
      .select("name email")
      .sort({ name: 1, email: 1 })
      .lean();
    res.json({ customers });
  } catch (err) {
    console.error("Failed to fetch registered customers:", err);
    res.status(500).json({ message: "Failed to fetch registered customers" });
  }
});

// PRODUCT
app.post("/admin/product", verifyAdmin, productImageUpload, async (req, res) => {
  try {
    let variants;
    try {
      variants = parseProductVariants(req.body.variants);
      if (variants !== undefined) variants = applyVariantImageUploads(variants, req);
    } catch (err) {
      return res.status(400).json({ message: err.message || "Invalid product variants" });
    }
    const product = await Product.create({
      ...req.body,
      materialComposition: String(req.body.materialComposition || "").trim(),
      ...(variants !== undefined ? { variants } : {}),
      image: req.files?.image?.[0]
        ? `/uploads/${req.files.image[0].filename}`
        : "",
    });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: "Failed to create product" });
  }
});

app.delete("/admin/product/:id", verifyAdmin, async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: "Product deleted" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete product" });
  }
});

app.put("/admin/product/:id", verifyAdmin, productImageUpload, async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (req.body.materialComposition !== undefined) {
      updateData.materialComposition = String(req.body.materialComposition).trim();
    }
    try {
      const variants = parseProductVariants(req.body.variants);
      if (variants !== undefined) {
        updateData.variants = applyVariantImageUploads(variants, req);
      }
    } catch (err) {
      return res.status(400).json({ message: err.message || "Invalid product variants" });
    }
    if (req.files?.image?.[0]) {
      updateData.image = `/uploads/${req.files.image[0].filename}`;
    }
    const product = await Product.findByIdAndUpdate(req.params.id, updateData, { new: true });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: "Failed to update product" });
  }
});

// ✅ ADMIN ORDERS (ALL ORDERS, NO LIMIT)
app.get("/admin/orders", verifyAdmin, async (req, res) => {
  try {
    const query = {};

    if (req.query.from && req.query.to) {
      query.createdAt = {
        $gte: new Date(req.query.from),
        $lte: new Date(req.query.to + "T23:59:59"),
      };
    }

    const orders = await Order.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    res.json({ orders });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});


app.put("/admin/orders/:id", verifyAdmin, async (req, res) => {
  await Order.findByIdAndUpdate(req.params.id, { status: req.body.status });
  res.json({ message: "Status updated" });
});

// SETTINGS (ADMIN)
app.put("/admin/settings", verifyAdmin, async (req, res) => {
  try {
    const whatsappNumber = String(req.body.whatsappNumber || "").replace(/\D/g, "");
    if (whatsappNumber && (whatsappNumber.length < 8 || whatsappNumber.length > 15)) {
      return res.status(400).json({
        message: "WhatsApp number must include the country code and contain 8 to 15 digits",
      });
    }

    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings({
        shippingAmount: req.body.shippingAmount !== undefined ? req.body.shippingAmount : 0,
        whatsappNumber,
      });
    } else {
      settings.shippingAmount = req.body.shippingAmount !== undefined ? req.body.shippingAmount : settings.shippingAmount;
      if (req.body.whatsappNumber !== undefined) {
        settings.whatsappNumber = whatsappNumber;
      }
    }
    await settings.save();
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: "Failed to update settings" });
  }
});

/* ================= USER ================= */

// SETTINGS (PUBLIC)
app.get("/settings", async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({ shippingAmount: 0, whatsappNumber: "" });
    }
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch settings" });
  }
});

// PRODUCTS
app.get("/products", async (req, res) => res.json(await Product.find()));
app.get("/products/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: "Invalid product ID or server error" });
  }
});
// PRODUCTS BY CATEGORY
app.get("/products/category/:category", async (req, res) => {
  try {
    const category = decodeURIComponent(req.params.category || "").trim();
    const escapedCategory = category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const products = await Product.find({
      category: { $regex: new RegExp(`^${escapedCategory}$`, "i") } // case-insensitive
    });

    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ORDERS
app.post("/orders", async (req, res) => {
  try {
    const order = await Order.create(req.body);
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: "Failed to create order" });
  }
});

app.get("/orders/:email", async (req, res) => {
  try {
    const orders = await Order.find({ userEmail: req.params.email })
      .sort({ createdAt: -1, _id: -1 })
      .lean();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch orders" });
  }
});

// Update order status (Demo/Client controls)
app.put("/orders/:id/status", async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json({ message: "Status updated successfully", order });
  } catch (err) {
    res.status(500).json({ message: "Failed to update order status" });
  }
});

/* ================= RAZORPAY PAYMENT ================= */

// 1. Create a Razorpay Order
app.post("/razorpay/order", async (req, res) => {
  try {
    const { amount } = req.body;
    if (!amount) {
      return res.status(400).json({ message: "Amount is required" });
    }

    const options = {
      amount: Math.round(amount * 100), // convert to paise
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);
    res.json({
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder",
    });
  } catch (error) {
    console.error("Razorpay Order Creation Failed:", error);
    res.status(500).json({ message: "Failed to create Razorpay order" });
  }
});

// 2. Verify Razorpay Payment Signature & Save Orders
app.post("/razorpay/verify", async (req, res) => {
  const stockChanges = [];
  const savedOrders = [];
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderDetails
    } = req.body;

    const key_secret = process.env.RAZORPAY_KEY_SECRET || "placeholder_secret";
    const shasum = crypto.createHmac("sha256", key_secret);
    shasum.update(`${razorpay_order_id}|${razorpay_payment_id}`);
    const digest = shasum.digest("hex");

    if (digest !== razorpay_signature) {
      return res.status(400).json({ message: "Transaction signature verification failed" });
    }

    if (!Array.isArray(orderDetails?.items)) {
      return res.status(400).json({ message: "Order items are required" });
    }

    for (const item of orderDetails.items) {
      const qty = Number(item.qty);
      if (!Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({ message: "Order quantity must be a positive whole number" });
      }
      const size = item.size || "";
      const color = item.color || "";
      const productId = item.productId || item._id || item.id;
      const product = await Product.findById(productId);
      if (!product) return res.status(400).json({ message: `${item.name} is no longer available` });
      if (product.variants.length) {
        const variant = product.variants.find((entry) =>
          entry.size === size && entry.color === color
        );
        if (!variant || variant.stock < qty) {
          return res.status(400).json({ message: `Insufficient stock for ${item.name}` });
        }
      }
    }

    for (const item of orderDetails.items) {
      const size = item.size || "";
      const color = item.color || "";
      const productId = item.productId || item._id || item.id;
      const product = await Product.findById(productId);
      if (product.variants.length) {
        const result = await Product.updateOne(
          {
            _id: productId,
            variants: {
              $elemMatch: { size, color, stock: { $gte: Number(item.qty) } },
            },
          },
          { $inc: { "variants.$.stock": -Number(item.qty) } }
        );
        if (!result.matchedCount) {
          throw new Error(`Insufficient stock for ${item.name}`);
        }
        stockChanges.push({ productId, size, color, qty: Number(item.qty) });
      }
      const order = await Order.create({
        productName: item.name,
        productId,
        size,
        color,
        quantity: item.qty,
        price: item.price * item.qty,
        userEmail: orderDetails.userEmail,
        userName: orderDetails.userName,
        shippingAddress: orderDetails.shippingAddress,
        status: "Ordered",
      });
      savedOrders.push(order);
    }

    res.json({ message: "Payment verified and orders saved successfully", orders: savedOrders });
  } catch (error) {
    for (const change of stockChanges) {
      await Product.updateOne(
        {
          _id: change.productId,
          variants: { $elemMatch: { size: change.size, color: change.color } },
        },
        { $inc: { "variants.$.stock": change.qty } }
      );
    }
    if (savedOrders.length) {
      await Order.deleteMany({ _id: { $in: savedOrders.map((order) => order._id) } });
    }
    console.error("Razorpay Verification Error:", error);
    res.status(500).json({ message: "Internal Server Error during verification" });
  }
});

/* ================= REVIEWS ================= */

// GET REVIEWS FOR A PRODUCT
app.get("/reviews/:productId", async (req, res) => {
  try {
    const reviews = await Review.find({ productId: req.params.productId }).sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch reviews" });
  }
});

// POST A NEW REVIEW
app.post("/reviews", upload.array("images", 5), async (req, res) => {
  try {
    const { productId, userEmail, userName, rating, comment } = req.body;

    // Save images if any
    const images = req.files ? req.files.map(file => `/uploads/${file.filename}`) : [];

    // Create review
    const review = await Review.create({
      productId,
      userEmail,
      userName,
      rating: Number(rating),
      comment,
      images
    });

    // Update Product averageRating and ratingCount
    const allReviews = await Review.find({ productId });
    const count = allReviews.length;
    const avg = allReviews.reduce((sum, r) => sum + r.rating, 0) / count;

    await Product.findByIdAndUpdate(productId, {
      averageRating: avg,
      ratingCount: count
    });

    res.json(review);
  } catch (err) {
    console.error("Review Error:", err);
    res.status(500).json({ message: "Failed to submit review" });
  }
});

/* ================= SUPPORT ================= */

// SUBMIT SUPPORT REQUEST
app.post("/support", upload.single("image"), async (req, res) => {
  try {
    const { userEmail, userName, message } = req.body;
    const support = await Support.create({
      userEmail,
      userName,
      message,
      image: req.file ? `/uploads/${req.file.filename}` : "",
    });
    res.json({ message: "Support request submitted", support });
  } catch (err) {
    res.status(500).json({ message: "Failed to submit request" });
  }
});

// GET SUPPORT REQUESTS (ADMIN)
app.get("/admin/support", verifyAdmin, async (req, res) => {
  try {
    const requests = await Support.find().sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch support requests" });
  }
});

// ADMIN REPLY
app.put("/admin/support/:id/reply", verifyAdmin, async (req, res) => {
  try {
    await Support.findByIdAndUpdate(req.params.id, {
      reply: req.body.reply,
      replyAt: new Date(),
    });
    res.json({ message: "Reply sent" });
  } catch (err) {
    res.status(500).json({ message: "Failed to send reply" });
  }
});

// GET USER SUPPORT HISTORY
app.get("/support/history/:email", async (req, res) => {
  try {
    const history = await Support.find({ userEmail: req.params.email }).sort({ createdAt: -1 });
    res.json(history);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch history" });
  }
});

/* ================= SERVER ================= */

