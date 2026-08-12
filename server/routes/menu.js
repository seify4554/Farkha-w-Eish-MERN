const express = require("express");
const { MenuItem } = require("../models/models");
const { authenticate, authorize } = require("../middleware/auth");
const router = express.Router();

function normalizePayload(body) {
  const data = { ...body };
  if (data.price !== undefined) data.price = Number(data.price);
  if (data.stockQuantity !== undefined) data.stockQuantity = Number(data.stockQuantity || 0);
  if (data.stockItem === "" || data.stockItem === undefined) data.stockItem = null;
  return data;
}

router.use(authenticate);
router.get("/", async (req, res) => {
  try {
    res.json(await MenuItem.find().populate("category").populate("stockItem").sort({ createdAt: -1 }));
  } catch (error) { res.status(500).json({ error: error.message }); }
});
router.post("/", authorize("Admin"), async (req, res) => {
  try {
    const item = await MenuItem.create(normalizePayload(req.body));
    res.status(201).json(await item.populate(["category", "stockItem"]));
  } catch (error) { res.status(400).json({ error: error.message }); }
});
router.put("/:id", authorize("Admin"), async (req, res) => {
  try {
    const item = await MenuItem.findByIdAndUpdate(req.params.id, normalizePayload(req.body), { new: true, runValidators: true })
      .populate("category").populate("stockItem");
    if (!item) return res.status(404).json({ error: "Menu item not found." });
    res.json(item);
  } catch (error) { res.status(400).json({ error: error.message }); }
});
router.delete("/:id", authorize("Admin"), async (req, res) => {
  try {
    const item = await MenuItem.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ error: "Menu item not found." });
    res.json({ message: "Deleted" });
  } catch (error) { res.status(400).json({ error: error.message }); }
});
module.exports = router;
