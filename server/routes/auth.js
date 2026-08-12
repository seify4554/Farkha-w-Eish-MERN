const express = require("express");
const { User } = require("../models/models");
const { authenticate } = require("../middleware/auth");
const { hashPassword, verifyPassword, signToken, parseDurationSeconds } = require("../utils/security");
const { jwtSecret, jwtExpiresIn } = require("../config");

const router = express.Router();

function safeUser(user) {
  return { _id: user._id, name: user.name, email: user.email, role: user.role, phone: user.phone, active: user.active };
}
function tokenFor(user) {
  return signToken({ id: user._id.toString(), role: user.role }, jwtSecret, parseDurationSeconds(jwtExpiresIn));
}

router.post("/signup", async (req, res) => {
  try {
    const { name, email, password, phone = "" } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: "Name, email and password are required." });
    if (password.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters." });
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ error: "Email already exists." });
    const user = await User.create({ name: name.trim(), email: normalizedEmail, password: hashPassword(password), phone, role: "Employee" });
    res.status(201).json({ token: tokenFor(user), user: safeUser(user) });
  } catch (error) { res.status(400).json({ error: error.message }); }
});

router.post("/login", async (req, res) => {
  try {
    const user = await User.findOne({ email: String(req.body.email || "").trim().toLowerCase() }).select("+password");
    if (!user || user.active === false) return res.status(401).json({ error: "Invalid email or password." });

    const suppliedPassword = String(req.body.password || "");
    const modernHash = String(user.password || "").startsWith("scrypt$");
    const valid = modernHash ? verifyPassword(suppliedPassword, user.password) : suppliedPassword === String(user.password || "");
    if (!valid) return res.status(401).json({ error: "Invalid email or password." });

    // Upgrade legacy demo accounts that stored plain-text passwords in the old project version.
    if (!modernHash) { user.password = hashPassword(suppliedPassword); await user.save(); }
    res.json({ token: tokenFor(user), user: safeUser(user) });
  } catch (error) { res.status(400).json({ error: error.message }); }
});

router.get("/me", authenticate, (req, res) => res.json({ user: safeUser(req.user) }));
module.exports = router;
