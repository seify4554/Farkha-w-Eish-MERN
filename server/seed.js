const mongoose = require("mongoose");
const dns = require("node:dns");
const { mongoUri, dnsServers } = require("./config");

// Force the same DNS workaround used by the main server so seeding works on Windows/ISP DNS.
if (dnsServers.length) dns.setServers(dnsServers);
const { User, Category, MenuItem, Inventory, Recipe, Order, Attendance } = require("./models/models");
const { hashPassword } = require("./utils/security");

async function run() {
  await mongoose.connect(mongoUri);
  await Promise.all([
    User.deleteMany({}), Category.deleteMany({}), MenuItem.deleteMany({}), Inventory.deleteMany({}),
    Recipe.deleteMany({}), Order.deleteMany({}), Attendance.deleteMany({}),
  ]);

  const userData = [
    ["Admin Demo", "admin@farkha.local", "Admin123!", "Admin"],
    ["Cashier Demo", "cashier@farkha.local", "Cashier123!", "Cashier"],
    ["Chef Demo", "chef@farkha.local", "Chef123!", "Chef"],
    ["Employee Demo", "employee@farkha.local", "Employee123!", "Employee"],
  ];
  for (const [name, email, password, role] of userData) {
    await User.create({ name, email, password: hashPassword(password), role, active: true });
  }

  const cats = await Category.insertMany([
    { name: "Chicken Meals", nameAr: "وجبات الفراخ" },
    { name: "Shawarma", nameAr: "شاورما" },
    { name: "Sides", nameAr: "إضافات" },
    { name: "Drinks", nameAr: "مشروبات" },
  ]);

  const inv = await Inventory.insertMany([
    { name: "Chicken Breast", nameAr: "صدور فراخ", unit: "piece", quantity: 100, reorderLevel: 20, cost: 35 },
    { name: "Chicken Thigh", nameAr: "وراك فراخ", unit: "piece", quantity: 100, reorderLevel: 20, cost: 25 },
    { name: "Chicken Leg", nameAr: "دبوس فراخ", unit: "piece", quantity: 100, reorderLevel: 20, cost: 20 },
    { name: "Fries", nameAr: "بطاطس", unit: "g", quantity: 20000, reorderLevel: 3000, cost: 0.08 },
    { name: "Coleslaw", nameAr: "كول سلو", unit: "g", quantity: 20000, reorderLevel: 3000, cost: 0.05 },
    { name: "Soda Can", nameAr: "كانز", unit: "can", quantity: 100, reorderLevel: 20, cost: 12 },
    { name: "Shawarma", nameAr: "شاورما", unit: "g", quantity: 15000, reorderLevel: 2000, cost: 0.2 },
    { name: "Bread", nameAr: "عيش", unit: "piece", quantity: 200, reorderLevel: 30, cost: 3 },
  ]);

  const items = await MenuItem.insertMany([
    { name: "1/2 Grilled Chicken Meal", nameAr: "وجبة نصف فرخة مشوية", category: cats[0]._id, price: 180, description: "Half chicken with fries, coleslaw and soda" },
    { name: "1/4 Grilled Chicken Meal", nameAr: "وجبة ربع فرخة مشوية", category: cats[0]._id, price: 105, description: "Quarter chicken with fries, coleslaw and soda" },
    { name: "Shawarma Sandwich Meal", nameAr: "وجبة ساندوتش شاورما", category: cats[1]._id, price: 95, description: "Shawarma sandwich with fries, coleslaw and soda" },
    { name: "Fries", nameAr: "بطاطس", category: cats[2]._id, price: 35, stockItem: inv[3]._id, stockQuantity: 200 },
    { name: "Coleslaw", nameAr: "كول سلو", category: cats[2]._id, price: 30, stockItem: inv[4]._id, stockQuantity: 200 },
    { name: "Soda", nameAr: "كانز", category: cats[3]._id, price: 20, stockItem: inv[5]._id, stockQuantity: 1 },
  ]);

  await Recipe.create([
    { menuItem: items[0]._id, ingredients: [{ inventoryItem: inv[0]._id, quantity: 1 }, { inventoryItem: inv[1]._id, quantity: 1 }, { inventoryItem: inv[3]._id, quantity: 200 }, { inventoryItem: inv[4]._id, quantity: 200 }, { inventoryItem: inv[5]._id, quantity: 1 }] },
    { menuItem: items[1]._id, ingredients: [{ inventoryItem: inv[1]._id, quantity: 1 }, { inventoryItem: inv[3]._id, quantity: 200 }, { inventoryItem: inv[4]._id, quantity: 200 }, { inventoryItem: inv[5]._id, quantity: 1 }] },
    { menuItem: items[2]._id, ingredients: [{ inventoryItem: inv[6]._id, quantity: 150 }, { inventoryItem: inv[7]._id, quantity: 1 }, { inventoryItem: inv[3]._id, quantity: 200 }, { inventoryItem: inv[4]._id, quantity: 200 }, { inventoryItem: inv[5]._id, quantity: 1 }] },
  ]);

  console.log("Seed complete. Demo users created.");
  await mongoose.disconnect();
}

run().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
