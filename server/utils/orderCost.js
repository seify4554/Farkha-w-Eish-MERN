const { Order, Recipe, Inventory, MenuItem } = require("../models/models");

function money(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function addDeduction(map, inventoryId, amount) {
  if (!inventoryId || !(Number(amount) > 0)) return;
  const key = inventoryId.toString();
  map.set(key, (map.get(key) || 0) + Number(amount));
}

async function buildStockDeductions(order) {
  const deductions = new Map();

  for (const item of order.items || []) {
    const menuItemId = item.menuItem?._id || item.menuItem;
    if (!menuItemId) continue;

    const recipe = await Recipe.findOne({ menuItem: menuItemId }).lean();
    if (recipe?.ingredients?.length) {
      for (const ingredient of recipe.ingredients) {
        addDeduction(deductions, ingredient.inventoryItem, Number(ingredient.quantity) * Number(item.quantity || 0));
      }
      continue;
    }

    const menuItem = await MenuItem.findById(menuItemId).select("stockItem stockQuantity").lean();
    if (menuItem?.stockItem && Number(menuItem.stockQuantity) > 0) {
      addDeduction(deductions, menuItem.stockItem, Number(menuItem.stockQuantity) * Number(item.quantity || 0));
    }
  }

  return deductions;
}

async function calculateOrderCost(order, { validateStock = false, deductStock = false } = {}) {
  const deductions = await buildStockDeductions(order);
  if (!deductions.size) {
    return { costOfGoodsSold: 0, grossProfit: money(order.total || 0), costBreakdown: [] };
  }

  const ids = [...deductions.keys()];
  const stockItems = await Inventory.find({ _id: { $in: ids } });
  const byId = new Map(stockItems.map((item) => [item._id.toString(), item]));
  const breakdown = [];

  for (const [id, required] of deductions.entries()) {
    const stock = byId.get(id);
    if (!stock) {
      if (validateStock) throw new Error("A stock item used by this order no longer exists.");
      continue;
    }
    if (validateStock && Number(stock.quantity) < required) {
      throw new Error(`Not enough stock for ${stock.name}. Required ${required} ${stock.unit}, available ${stock.quantity} ${stock.unit}.`);
    }

    const unitCost = Number(stock.cost || 0);
    breakdown.push({
      inventoryItem: stock._id,
      name: stock.name,
      nameAr: stock.nameAr || "",
      unit: stock.unit,
      quantity: required,
      unitCost,
      totalCost: money(required * unitCost),
    });
  }

  if (deductStock) {
    for (const [id, required] of deductions.entries()) {
      if (byId.has(id)) {
        await Inventory.findByIdAndUpdate(id, { $inc: { quantity: -required } }, { runValidators: true });
      }
    }
  }

  const costOfGoodsSold = money(breakdown.reduce((sum, line) => sum + Number(line.totalCost || 0), 0));
  return {
    costOfGoodsSold,
    grossProfit: money(Number(order.total || 0) - costOfGoodsSold),
    costBreakdown: breakdown,
  };
}

async function restoreStockForOrder(order) {
  // Prefer the saved snapshot so a later recipe edit cannot change what gets restored.
  if (Array.isArray(order.costBreakdown) && order.costBreakdown.length) {
    for (const line of order.costBreakdown) {
      if (line.inventoryItem && Number(line.quantity) > 0) {
        await Inventory.findByIdAndUpdate(line.inventoryItem, { $inc: { quantity: Number(line.quantity) } }, { runValidators: true });
      }
    }
    return;
  }

  // Fallback for legacy orders that predate financial snapshots.
  const deductions = await buildStockDeductions(order);
  for (const [id, amount] of deductions.entries()) {
    await Inventory.findByIdAndUpdate(id, { $inc: { quantity: amount } }, { runValidators: true });
  }
}

async function repairLegacyOrderCostSnapshots() {
  const orders = await Order.find({
    status: { $in: ["Ready", "Completed"] },
    financeCapturedAt: { $exists: false },
  });
  let repaired = 0;
  for (const order of orders) {
    try {
      const snapshot = await calculateOrderCost(order);
      order.costOfGoodsSold = snapshot.costOfGoodsSold;
      order.grossProfit = snapshot.grossProfit;
      order.costBreakdown = snapshot.costBreakdown;
      order.financeCapturedAt = new Date();
      if (order.status === "Completed" && !order.completedAt) order.completedAt = order.updatedAt || order.createdAt || new Date();
      order.costSnapshotEstimated = true;
      await order.save();
      repaired += 1;
    } catch (error) {
      console.warn(`Could not repair finance snapshot for ${order.orderNumber || order._id}: ${error.message}`);
    }
  }
  return repaired;
}

module.exports = { money, buildStockDeductions, calculateOrderCost, restoreStockForOrder, repairLegacyOrderCostSnapshots };
