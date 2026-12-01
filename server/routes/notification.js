const router = require("express").Router();
const Notification = require("../models/notification");
const { requireAuth } = require("../middleware/auth");
const { publicUser } = require("../controller/customer");
const { wrap, fail, checkId } = require("../lib/http");

router.get("/me", requireAuth, wrap(async (req, res) => res.json(publicUser(req.user))));

router.put("/me/language", requireAuth, wrap(async (req, res) => {
  req.user.language = req.body.language;
  await req.user.save();
  res.json({ ok: true });
}));

router.get("/notifications", requireAuth, wrap(async (req, res) => {
  res.json(await Notification.find({ customerId: String(req.user._id) }).sort({ createdAt: -1 }).limit(100).lean());
}));

router.post("/notifications/:id/read", requireAuth, wrap(async (req, res) => {
  await Notification.updateOne({ _id: checkId(req.params.id), customerId: String(req.user._id) }, { readAt: new Date() });
  res.json({ ok: true });
}));

router.get("/notifications/preferences", requireAuth, (req, res) =>
  res.json({ preferences: req.user.notificationPreferences, vapidPublicKey: process.env.VAPID_PUBLIC_KEY || null }));

router.put("/notifications/preferences", requireAuth, wrap(async (req, res) => {
  for (const key of ["email", "push", "reminders", "promotions"]) {
    if (typeof req.body[key] === "boolean") req.user.notificationPreferences[key] = req.body[key];
  }
  await req.user.save();
  res.json(req.user.notificationPreferences);
}));

router.post("/notifications/subscribe", requireAuth, wrap(async (req, res) => {
  const sub = req.body;
  // Only accept known browser push services, so the server cannot be pointed at other hosts.
  const host = (() => { try { const u = new URL(sub.endpoint); return u.protocol === "https:" ? u.hostname : ""; } catch { return ""; } })();
  const known = /(^|\.)(googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/.test(host);
  if (!known || !sub.keys?.p256dh || !sub.keys?.auth) throw fail(400, "Invalid push subscription");
  req.user.pushSubscriptions = [...req.user.pushSubscriptions.filter((s) => s.endpoint !== sub.endpoint), { endpoint: sub.endpoint, keys: sub.keys }].slice(-5);
  await req.user.save();
  res.json({ ok: true });
}));

module.exports = router;
