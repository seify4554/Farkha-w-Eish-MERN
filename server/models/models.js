const mongoose = require("mongoose");

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["Admin", "Cashier", "Chef", "Employee"],
      default: "Employee",
    },
    phone: { type: String, default: "" },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    nameAr: { type: String, default: "" },
    description: { type: String, default: "" },
  },
  { timestamps: true }
);

const menuItemSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    nameAr: { type: String, default: "" },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    price: { type: Number, required: true, min: 0 },
    description: { type: String, default: "" },
    // Optional direct stock link for standalone sellable items (e.g. soda/fries).
    // If a Recipe exists for this menu item, the Recipe takes priority.
    stockItem: { type: Schema.Types.ObjectId, ref: "Inventory", default: null },
    stockQuantity: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const inventorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    nameAr: { type: String, default: "" },
    unit: { type: String, required: true, trim: true },
    quantity: { type: Number, default: 0, min: 0 },
    reorderLevel: { type: Number, default: 0, min: 0 },
    cost: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

const recipeSchema = new Schema(
  {
    menuItem: { type: Schema.Types.ObjectId, ref: "MenuItem", unique: true, required: true },
    ingredients: [
      {
        inventoryItem: { type: Schema.Types.ObjectId, ref: "Inventory", required: true },
        quantity: { type: Number, required: true, min: 0 },
      },
    ],
  },
  { timestamps: true }
);

const orderSchema = new Schema(
  {
    orderNumber: { type: String, unique: true, index: true },
    items: [
      {
        menuItem: { type: Schema.Types.ObjectId, ref: "MenuItem" },
        name: String,
        nameAr: String,
        quantity: { type: Number, min: 1 },
        price: { type: Number, min: 0 },
      },
    ],
    total: { type: Number, min: 0 },
    paymentMethod: { type: String, enum: ["Cash", "Card"], default: "Cash" },
    status: {
      type: String,
      enum: ["Pending", "Preparing", "Ready", "Completed"],
      default: "Pending",
    },
    // Kitchen timing is captured on the server so the cooking timer stays trustworthy
    // even if a browser is refreshed or a different staff member opens the order.
    preparingStartedAt: Date,
    readyAt: Date,
    cookingDurationSeconds: { type: Number, min: 0 },
    preparedBy: { type: Schema.Types.ObjectId, ref: "User" },
    // Completion means the finished order was physically handed to the customer.
    completedBy: { type: Schema.Types.ObjectId, ref: "User" },
    // Marks that inventory was already consumed for this order, preventing double deduction.
    stockDeductedAt: Date,
    // Financial snapshot captured when stock is consumed. Historical profit therefore
    // does not change later if an admin changes an ingredient cost.
    costOfGoodsSold: { type: Number, min: 0 },
    grossProfit: Number,
    financeCapturedAt: Date,
    completedAt: Date,
    costSnapshotEstimated: { type: Boolean, default: false },
    costBreakdown: [
      {
        inventoryItem: { type: Schema.Types.ObjectId, ref: "Inventory" },
        name: String,
        nameAr: String,
        unit: String,
        quantity: Number,
        unitCost: Number,
        totalCost: Number,
      },
    ],
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

const attendanceSchema = new Schema(
  {
    employee: { type: Schema.Types.ObjectId, ref: "User", required: true },
    scheduledIn: { type: String, default: "10:00" },
    scheduledOut: { type: String, default: "18:00" },
    clockIn: { type: Date, required: true },
    clockOut: Date,
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    accuracyMeters: Number,
    distanceMeters: Number,
    hoursWorked: Number,
    status: String,
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);
const Category = mongoose.model("Category", categorySchema);
const MenuItem = mongoose.model("MenuItem", menuItemSchema);
const Inventory = mongoose.model("Inventory", inventorySchema);
const Recipe = mongoose.model("Recipe", recipeSchema);
const Order = mongoose.model("Order", orderSchema);
const Attendance = mongoose.model("Attendance", attendanceSchema);

module.exports = { User, Category, MenuItem, Inventory, Recipe, Order, Attendance };
