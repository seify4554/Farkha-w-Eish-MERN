const express = require("express");
const { Attendance } = require("../models/models");
const { authenticate, authorize } = require("../middleware/auth");
const router = express.Router();

// MSA University, 6th October Campus. Address confirmed from the university site.
const STORE = {
  name: "Farkha w Eish - MSA Demo Branch",
  address: "26 July Mehwar Road intersection with Wahat Road, 6th October City, Egypt",
  latitude: 29.956673,
  longitude: 30.958153,
  onSiteRadiusMeters: 300,
  nearbyRadiusMeters: 1500,
};

function distanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLng = (lng2 - lng1) * toRad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function locationStatus(distance) {
  if (distance <= STORE.onSiteRadiusMeters) return "On site";
  if (distance <= STORE.nearbyRadiusMeters) return "Nearby";
  return "Remote";
}

router.use(authenticate);
router.get("/store", (req, res) => res.json(STORE));

router.get("/", async (req, res) => {
  try {
    const filter = req.user.role === "Admin" ? {} : { employee: req.user._id };
    res.json(await Attendance.find(filter).populate("employee", "name email role").sort({ clockIn: -1 }));
  } catch (error) { res.status(500).json({ error: error.message }); }
});

router.post("/clock-in", async (req, res) => {
  try {
    const latitude = Number(req.body.latitude);
    const longitude = Number(req.body.longitude);
    const accuracyMeters = Number(req.body.accuracyMeters || 0);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return res.status(400).json({ error: "A valid GPS latitude and longitude are required." });

    const openShift = await Attendance.findOne({ employee: req.user._id, clockOut: { $exists: false } }).sort({ clockIn: -1 });
    if (openShift) return res.status(409).json({ error: "You are already clocked in. Clock out first." });

    const distance = distanceMeters(STORE.latitude, STORE.longitude, latitude, longitude);
    const record = await Attendance.create({
      employee: req.user._id,
      latitude,
      longitude,
      accuracyMeters,
      distanceMeters: distance,
      clockIn: new Date(),
      status: locationStatus(distance),
    });

    res.status(201).json({ record: await record.populate("employee", "name email role"), store: STORE, clockInAllowed: true });
  } catch (error) { res.status(400).json({ error: error.message }); }
});

router.put("/:id/clock-out", async (req, res) => {
  try {
    const record = await Attendance.findById(req.params.id);
    if (!record) return res.status(404).json({ error: "Attendance record not found." });
    const ownsRecord = record.employee.toString() === req.user._id.toString();
    if (!ownsRecord && req.user.role !== "Admin") return res.status(403).json({ error: "You can only clock out your own shift." });
    if (record.clockOut) return res.status(400).json({ error: "This shift is already clocked out." });

    record.clockOut = new Date();
    record.hoursWorked = Math.max(0, (record.clockOut - record.clockIn) / 3600000);
    await record.save();
    res.json(await record.populate("employee", "name email role"));
  } catch (error) { res.status(400).json({ error: error.message }); }
});

router.delete("/:id", authorize("Admin"), async (req, res) => {
  try {
    const record = await Attendance.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ error: "Attendance record not found." });
    res.json({ message: "Deleted" });
  } catch (error) { res.status(400).json({ error: error.message }); }
});

module.exports = router;
