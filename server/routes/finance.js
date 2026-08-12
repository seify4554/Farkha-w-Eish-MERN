const express = require("express");
const { Order, Inventory } = require("../models/models");
const { authenticate, authorize } = require("../middleware/auth");
const { calculateOrderCost, money } = require("../utils/orderCost");

const router = express.Router();
router.use(authenticate, authorize("Admin"));

function cairoDateKey(value) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));
  const get = (type) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function emptySummary() {
  return {
    revenue: 0,
    stockCost: 0,
    grossProfit: 0,
    grossMarginPercent: 0,
    completedOrders: 0,
    itemsSold: 0,
    averageOrder: 0,
    cashSales: 0,
    cardSales: 0,
  };
}

function finalizeSummary(summary) {
  summary.revenue = money(summary.revenue);
  summary.stockCost = money(summary.stockCost);
  summary.grossProfit = money(summary.revenue - summary.stockCost);
  summary.averageOrder = summary.completedOrders ? money(summary.revenue / summary.completedOrders) : 0;
  summary.grossMarginPercent = summary.revenue ? money((summary.grossProfit / summary.revenue) * 100) : 0;
  summary.cashSales = money(summary.cashSales);
  summary.cardSales = money(summary.cardSales);
  return summary;
}

function addOrder(summary, order, cost) {
  const revenue = Number(order.total || 0);
  summary.revenue += revenue;
  summary.stockCost += Number(cost || 0);
  summary.completedOrders += 1;
  summary.itemsSold += (order.items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  if (order.paymentMethod === "Card") summary.cardSales += revenue;
  else summary.cashSales += revenue;
}

router.get("/summary", async (req, res) => {
  try {
    const [orders, inventory] = await Promise.all([
      Order.find({ status: "Completed" }).sort({ createdAt: 1 }),
      Inventory.find().select("name nameAr unit quantity cost"),
    ]);

    const todayKey = cairoDateKey(new Date());
    const today = emptySummary();
    const allTime = emptySummary();
    const dailyMap = new Map();

    for (const order of orders) {
      let cost = Number(order.costOfGoodsSold);
      if (!Number.isFinite(cost)) {
        const snapshot = await calculateOrderCost(order);
        cost = snapshot.costOfGoodsSold;
        order.costOfGoodsSold = snapshot.costOfGoodsSold;
        order.grossProfit = snapshot.grossProfit;
        order.costBreakdown = snapshot.costBreakdown;
        order.financeCapturedAt = new Date();
        order.costSnapshotEstimated = true;
        if (!order.completedAt) order.completedAt = order.updatedAt || order.createdAt || new Date();
        await order.save();
      }

      const key = cairoDateKey(order.completedAt || order.updatedAt || order.createdAt);
      if (!dailyMap.has(key)) dailyMap.set(key, emptySummary());
      addOrder(dailyMap.get(key), order, cost);
      addOrder(allTime, order, cost);
      if (key === todayKey) addOrder(today, order, cost);
    }

    const last7Days = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date(Date.now() - offset * 24 * 60 * 60 * 1000);
      const key = cairoDateKey(date);
      last7Days.push({ date: key, ...finalizeSummary(dailyMap.get(key) || emptySummary()) });
    }

    const currentStockValue = money(inventory.reduce(
      (sum, item) => sum + Number(item.quantity || 0) * Number(item.cost || 0),
      0
    ));

    res.json({
      currency: "EGP",
      timezone: "Africa/Cairo",
      today: finalizeSummary(today),
      allTime: finalizeSummary(allTime),
      last7Days,
      currentStockValue,
      costingMethod: "Ingredient quantity used × inventory cost per unit, snapshotted when stock is deducted.",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
