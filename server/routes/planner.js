const router = require("express").Router();
const SavedRoute = require("../models/savedroute");
const maps = require("../services/maps");
const { requireAuth } = require("../middleware/auth");
const { wrap, fail, checkId } = require("../lib/http");

// Small per-IP limit to protect the free map services.
const hits = new Map();
function limit(req, res, next) {
  const now = Date.now();
  const recent = (hits.get(req.ip) || []).filter((t) => now - t < 60000);
  if (recent.length >= 30) return res.status(429).json({ error: "Too many requests, wait a minute" });
  hits.set(req.ip, [...recent, now]);
  next();
}

router.get("/planner/geocode", limit, wrap(async (req, res) => {
  const query = String(req.query.q || "").trim();
  if (query.length < 3) throw fail(400, "Type at least 3 characters");
  res.json(await maps.geocode(query.slice(0, 200), String(req.query.lang || "en")));
}));

router.post("/planner/directions", limit, wrap(async (req, res) => res.json(await maps.directions(req.body.points))));

router.get("/planner/saved", requireAuth, wrap(async (req, res) => {
  res.json(await SavedRoute.find({ customerId: String(req.user._id) }).sort({ useCount: -1, updatedAt: -1 }).lean());
}));

router.post("/planner/saved", requireAuth, wrap(async (req, res) => {
  maps.checkPoints(req.body.points);
  const customerId = String(req.user._id);
  if ((await SavedRoute.countDocuments({ customerId })) >= 20) throw fail(400, "You can save up to 20 routes");
  res.status(201).json(await SavedRoute.create({ customerId, name: req.body.name, points: req.body.points, alerts: !!req.body.alerts }));
}));

const own = (req) => ({ _id: checkId(req.params.id), customerId: String(req.user._id) });
router.post("/planner/saved/:id/use", requireAuth, wrap(async (req, res) => {
  await SavedRoute.updateOne(own(req), { $inc: { useCount: 1 } });
  res.json({ ok: true });
}));
router.put("/planner/saved/:id/alerts", requireAuth, wrap(async (req, res) => {
  await SavedRoute.updateOne(own(req), { alerts: !!req.body.alerts });
  res.json({ ok: true });
}));
router.delete("/planner/saved/:id", requireAuth, wrap(async (req, res) => {
  await SavedRoute.deleteOne(own(req));
  res.json({ ok: true });
}));

module.exports = router;
