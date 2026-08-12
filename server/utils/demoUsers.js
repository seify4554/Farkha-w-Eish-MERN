const { User } = require("../models/models");
const { hashPassword, verifyPassword } = require("./security");

const DEMO_USERS = [
  { name: "Admin Demo", email: "admin@farkha.local", password: "Admin123!", role: "Admin" },
  { name: "Cashier Demo", email: "cashier@farkha.local", password: "Cashier123!", role: "Cashier" },
  { name: "Chef Demo", email: "chef@farkha.local", password: "Chef123!", role: "Chef" },
  { name: "Employee Demo", email: "employee@farkha.local", password: "Employee123!", role: "Employee" },
];

async function ensureDemoUsers() {
  for (const demo of DEMO_USERS) {
    let user = await User.findOne({ email: demo.email }).select("+password");

    if (!user) {
      await User.create({
        name: demo.name,
        email: demo.email,
        password: hashPassword(demo.password),
        role: demo.role,
        active: true,
      });
      continue;
    }

    user.name = demo.name;
    user.role = demo.role;
    user.active = true;

    const stored = String(user.password || "");
    const isScrypt = stored.startsWith("scrypt$");
    const passwordMatches = isScrypt
      ? verifyPassword(demo.password, stored)
      : stored === demo.password;

    // These are fixed college-demo accounts, so repair a stale/old password automatically.
    if (!passwordMatches || !isScrypt) {
      user.password = hashPassword(demo.password);
    }

    await user.save();
  }
}

module.exports = { DEMO_USERS, ensureDemoUsers };
