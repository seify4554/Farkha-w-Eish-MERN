const { User } = require("../models/models");
const { verifyToken } = require("../utils/security");
const { jwtSecret } = require("../config");

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: "Authentication required." });

    const payload = verifyToken(token, jwtSecret);
    const user = await User.findById(payload.id).select("name email role phone active");
    if (!user || user.active === false) return res.status(401).json({ error: "Account is inactive or unavailable." });

    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired login session." });
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: "You do not have permission to perform this action." });
    next();
  };
}

module.exports = { authenticate, authorize };
