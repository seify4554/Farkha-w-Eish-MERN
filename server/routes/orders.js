const express = require("express");
const { Order, MenuItem } = require("../models/models");
const { authenticate, authorize } = require("../middleware/auth");
const { calculateOrderCost, restoreStockForOrder } = require("../utils/orderCost");

const router = express.Router();
router.use(authenticate);

function populateOrder(query) {
  return query
    .populate("items.menuItem")
    .populate("createdBy", "name role")
    .populate("preparedBy", "name role")
    .populate("completedBy", "name role");
}

router.get("/", authorize("Admin", "Cashier", "Chef"), async (req, res) => {
  try {
    const orders = await populateOrder(Order.find().sort({ createdAt: -1 }));
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// A focused queue for the staff member who physically hands the finished order to the customer.
router.get("/pickup", authorize("Admin", "Cashier", "Employee"), async (req, res) => {
  try {
    const orders = await populateOrder(Order.find({ status: "Ready" }).sort({ readyAt: 1, createdAt: 1 }));
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/", authorize("Admin", "Cashier"), async (req, res) => {
  try {
    if (!Array.isArray(req.body.items) || !req.body.items.length) {
      return res.status(400).json({ error: "Order must contain at least one item." });
    }

    // Prices are re-read from MongoDB. The browser sends IDs + quantities only,
    // so a modified browser request cannot fake the sale total or profit report.
    const items = [];
    let total = 0;
    for (const requested of req.body.items) {
      const quantity = Number(requested.quantity);
      if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({ error: "Order item quantity must be a positive whole number." });
      }

      const menuItem = await MenuItem.findById(requested.menuItem);
      if (!menuItem || menuItem.active === false) {
        return res.status(400).json({ error: "One of the selected menu items is unavailable." });
      }

      items.push({
        menuItem: menuItem._id,
        name: menuItem.name,
        nameAr: menuItem.nameAr || "",
        quantity,
        price: Number(menuItem.price),
      });
      total += Number(menuItem.price) * quantity;
    }

    const paymentMethod = ["Cash", "Card"].includes(req.body.paymentMethod) ? req.body.paymentMethod : "Cash";
    const orderNumber = `ORD-${Date.now().toString().slice(-8)}`;
    const order = await Order.create({
      items,
      total: Math.round((total + Number.EPSILON) * 100) / 100,
      paymentMethod,
      orderNumber,
      createdBy: req.user._id,
    });

    res.status(201).json(order);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

function allowedStatusChange(role, fromStatus, toStatus) {
  const expectedNext = {
    Pending: "Preparing",
    Preparing: "Ready",
    Ready: "Completed",
  }[fromStatus];

  if (!expectedNext || toStatus !== expectedNext) return false;
  if (["Pending", "Preparing"].includes(fromStatus)) return ["Admin", "Chef"].includes(role);
  if (fromStatus === "Ready") return ["Admin", "Cashier", "Employee"].includes(role);
  return false;
}

router.put("/:id", authorize("Admin", "Cashier", "Chef", "Employee"), async (req, res) => {
  try {
    const oldOrder = await Order.findById(req.params.id);
    if (!oldOrder) return res.status(404).json({ error: "Order not found." });

    const allowed = {};

    if (req.body.status !== undefined) {
      const nextStatus = String(req.body.status);
      if (oldOrder.status === "Completed") {
        return res.status(400).json({ error: "Completed orders cannot be reopened because stock and profit are already finalized." });
      }
      if (!allowedStatusChange(req.user.role, oldOrder.status, nextStatus)) {
        return res.status(403).json({
          error: "Invalid order workflow for your role. Kitchen staff cook until Ready; pickup staff complete Ready orders after handover.",
        });
      }
      allowed.status = nextStatus;

      const now = new Date();
      if (nextStatus === "Preparing") {
        allowed.preparingStartedAt = oldOrder.preparingStartedAt || now;
      }

      if (nextStatus === "Ready") {
        const startedAt = oldOrder.preparingStartedAt || oldOrder.updatedAt || oldOrder.createdAt || now;
        allowed.readyAt = now;
        allowed.cookingDurationSeconds = Math.max(0, Math.round((now.getTime() - new Date(startedAt).getTime()) / 1000));
        allowed.preparedBy = req.user._id;
      }

      if (nextStatus === "Completed") {
        allowed.completedAt = oldOrder.completedAt || now;
        allowed.completedBy = req.user._id;
      }
    }

    // Payment can only be corrected by Admin/Cashier before the order consumes stock.
    if (req.body.paymentMethod !== undefined) {
      if (!["Admin", "Cashier"].includes(req.user.role)) {
        return res.status(403).json({ error: "Only Admin or Cashier can change the payment method." });
      }
      if (oldOrder.stockDeductedAt) {
        return res.status(400).json({ error: "Payment method cannot be changed after stock and finance are finalized." });
      }
      if (!["Cash", "Card"].includes(req.body.paymentMethod)) {
        return res.status(400).json({ error: "Payment method must be Cash or Card." });
      }
      allowed.paymentMethod = req.body.paymentMethod;
    }

    if (req.body.items !== undefined || req.body.total !== undefined) {
      return res.status(400).json({ error: "Order items and total are calculated by the server and cannot be edited directly." });
    }

    if (!Object.keys(allowed).length) {
      return res.status(400).json({ error: "No supported order changes were provided." });
    }

    // Stock belongs to the cooking stage. It is consumed when the kitchen confirms the food is Ready.
    // Completed is retained as a defensive fallback for legacy orders that somehow skipped the old deduction.
    if (["Ready", "Completed"].includes(allowed.status) && !oldOrder.stockDeductedAt) {
      const snapshot = await calculateOrderCost(oldOrder, { validateStock: true, deductStock: true });
      allowed.stockDeductedAt = new Date();
      allowed.costOfGoodsSold = snapshot.costOfGoodsSold;
      allowed.grossProfit = snapshot.grossProfit;
      allowed.costBreakdown = snapshot.costBreakdown;
      allowed.financeCapturedAt = new Date();
      allowed.costSnapshotEstimated = false;
    }

    const order = await populateOrder(
      Order.findByIdAndUpdate(req.params.id, allowed, { new: true, runValidators: true })
    );
    res.json(order);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.delete("/:id", authorize("Admin"), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found." });
    if (order.stockDeductedAt) await restoreStockForOrder(order);
    await order.deleteOne();
    res.json({ message: "Deleted", stockRestored: Boolean(order.stockDeductedAt) });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
