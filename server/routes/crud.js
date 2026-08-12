const express = require("express");
const { authenticate, authorize } = require("../middleware/auth");

function crud(Model, options = {}) {
  const router = express.Router();
  const populate = options.populate || null;
  const readRoles = options.readRoles || ["Admin"];
  const writeRoles = options.writeRoles || ["Admin"];

  router.use(authenticate);

  router.get("/", authorize(...readRoles), async (req, res) => {
    try {
      let query = Model.find();
      if (populate) query = query.populate(populate);
      res.json(await query.sort({ createdAt: -1 }));
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  router.post("/", authorize(...writeRoles), async (req, res) => {
    try {
      res.status(201).json(await Model.create(req.body));
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  router.put("/:id", authorize(...writeRoles), async (req, res) => {
    try {
      const item = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
      if (!item) return res.status(404).json({ error: "Record not found." });
      res.json(item);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  router.delete("/:id", authorize(...writeRoles), async (req, res) => {
    try {
      const item = await Model.findByIdAndDelete(req.params.id);
      if (!item) return res.status(404).json({ error: "Record not found." });
      res.json({ message: "Deleted" });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  return router;
}

module.exports = crud;
