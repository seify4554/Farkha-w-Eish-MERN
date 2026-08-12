const { MenuItem, Inventory } = require("../models/models");

// Repairs the existing demo database without deleting anything.
// These defaults are only applied when the standalone item has no valid direct stock rule yet.
const DEFAULT_LINKS = [
  { menuName: "Fries", inventoryName: "Fries", quantity: 200 },
  { menuName: "Coleslaw", inventoryName: "Coleslaw", quantity: 200 },
  { menuName: "Soda", inventoryName: "Soda Can", quantity: 1 },
];

async function ensureStandaloneStockLinks() {
  let repaired = 0;
  for (const link of DEFAULT_LINKS) {
    const [menuItem, defaultStockItem] = await Promise.all([
      MenuItem.findOne({ name: link.menuName }),
      Inventory.findOne({ name: link.inventoryName }),
    ]);
    if (!menuItem || !defaultStockItem) continue;

    const currentStockExists = menuItem.stockItem
      ? Boolean(await Inventory.exists({ _id: menuItem.stockItem }))
      : false;
    const hasValidRule = currentStockExists && Number(menuItem.stockQuantity) > 0;
    if (hasValidRule) continue;

    menuItem.stockItem = defaultStockItem._id;
    menuItem.stockQuantity = link.quantity;
    await menuItem.save();
    repaired += 1;
  }
  return repaired;
}

module.exports = { ensureStandaloneStockLinks };
