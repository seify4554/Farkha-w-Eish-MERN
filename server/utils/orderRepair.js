const { Order } = require("../models/models");

// Old project versions deducted stock when an order became Ready but did not store a marker.
// Mark existing finished/ready orders so upgrading the project cannot deduct their stock a second time.
async function markLegacyFinishedOrdersAsDeducted() {
  const result = await Order.updateMany(
    { status: { $in: ["Ready", "Completed"] }, stockDeductedAt: { $exists: false } },
    { $set: { stockDeductedAt: new Date() } }
  );
  return result.modifiedCount || 0;
}

module.exports = { markLegacyFinishedOrdersAsDeducted };
