const express = require("express");
const mongoose = require("mongoose");
const dns = require("node:dns");
const cors = require("cors");
const { port, mongoUri, dnsServers } = require("./config");
const { ensureDemoUsers } = require("./utils/demoUsers");
const { ensureStandaloneStockLinks } = require("./utils/stockLinks");
const { markLegacyFinishedOrdersAsDeducted } = require("./utils/orderRepair");
const { repairLegacyOrderCostSnapshots } = require("./utils/orderCost");

// Force known public DNS resolvers before Mongoose performs MongoDB Atlas SRV lookup.
// This prevents Windows/ISP querySrv ECONNREFUSED failures seen on the demo machine.
if (dnsServers.length) dns.setServers(dnsServers);

const app = express();

function isAllowedOrigin(origin) {
  if (!origin) return true;
  try {
    const url = new URL(origin);
    return (
      (url.hostname === "localhost" || url.hostname === "127.0.0.1") &&
      (url.protocol === "http:" || url.protocol === "https:")
    );
  } catch {
    return false;
  }
}

app.use(cors({
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true,
}));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));

app.get("/api", (req, res) => res.json({
  message: "Farkha w Eish API is running",
  database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
}));

app.get("/api/health", (req, res) => {
  const states = ["disconnected", "connected", "connecting", "disconnecting"];
  const state = states[mongoose.connection.readyState] || "unknown";
  res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({
    api: "ok",
    database: state,
    port,
    dnsServers,
  });
});

app.use("/api", (req, res, next) => {
  if (mongoose.connection.readyState === 1) return next();
  return res.status(503).json({
    error: "Database is not connected yet. Check MongoDB Atlas Network Access and the server terminal.",
  });
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/users", require("./routes/users"));
app.use("/api/categories", require("./routes/categories"));
app.use("/api/menu", require("./routes/menu"));
app.use("/api/inventory", require("./routes/inventory"));
app.use("/api/recipes", require("./routes/recipes"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/attendance", require("./routes/attendance"));
app.use("/api/finance", require("./routes/finance"));

app.use((req, res) => res.status(404).json({ error: "API route not found." }));
app.use((error, req, res, next) => {
  if (String(error.message || "").startsWith("CORS blocked origin:")) {
    return res.status(403).json({ error: error.message });
  }
  console.error(error);
  return res.status(500).json({ error: "Internal server error." });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
  console.log(`Health check: http://localhost:${port}/api/health`);
  console.log(`Forced DNS resolvers: ${dnsServers.join(", ")}`);
});

async function connectMongo() {
  try {
    const connection = await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
    console.log(`Connected to MongoDB. Database: "${connection.connections[0].name}"`);
    await ensureDemoUsers();
    console.log("Demo login accounts are ready (Admin/Cashier/Chef/Employee).");
    const repairedStockLinks = await ensureStandaloneStockLinks();
    console.log(`Standalone stock links ready (Fries/Coleslaw/Soda). Repaired: ${repairedStockLinks}.`);
    const legacyOrdersMarked = await markLegacyFinishedOrdersAsDeducted();
    console.log(`Legacy ready/completed orders protected from double stock deduction: ${legacyOrdersMarked}.`);
    const repairedFinance = await repairLegacyOrderCostSnapshots();
    console.log(`Legacy order finance snapshots repaired: ${repairedFinance}.`);
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    console.error("The API remains running. Check Atlas access/DNS, then restart the server.");
  }
}

connectMongo();
