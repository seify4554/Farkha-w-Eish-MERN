const express = require("express");
const { User } = require("../models/models");
const { authenticate, authorize } = require("../middleware/auth");
const { hashPassword } = require("../utils/security");

const router = express.Router();
router.use(authenticate, authorize("Admin"));

router.get("/", async (req, res) => {
  try {
    res.json(await User.find().select("name email role phone active createdAt").sort({ createdAt: -1 }));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { name, email, password, role = "Employee", phone = "", active = true } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: "Name, email and password are required." });
    if (password.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters." });
    const user = await User.create({
      name,
      email: email.trim().toLowerCase(),
      password: hashPassword(password),
      role,
      phone,
      active: active === true || active === "true" || active === "on",
    });
    res.status(201).json({ _id: user._id, name: user.name, email: user.email, role: user.role, phone: user.phone, active: user.active });
  } catch (error) {
    res.status(400).json({ error: error.code === 11000 ? "Email already exists." : error.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const allowed = ["name", "email", "role", "phone", "active"];
    const updates = {};
    for (const key of allowed) if (req.body[key] !== undefined) updates[key] = req.body[key];
    if (updates.email) updates.email = updates.email.trim().toLowerCase();
    if (updates.active !== undefined) updates.active = updates.active === true || updates.active === "true" || updates.active === "on";
    if (req.body.password) {
      if (req.body.password.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters." });
      updates.password = hashPassword(req.body.password);
    }
    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true }).select("name email role phone active createdAt");
    if (!user) return res.status(404).json({ error: "User not found." });
    res.json(user);
  } catch (error) {
    res.status(400).json({ error: error.code === 11000 ? "Email already exists." : error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    if (req.user._id.toString() === req.params.id) return res.status(400).json({ error: "You cannot delete your own logged-in admin account." });
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found." });
    res.json({ message: "Deleted" });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
