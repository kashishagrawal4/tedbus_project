const router = require("express").Router();
const Post = require("../models/post");
const Review = require("../models/review");
const Customer = require("../models/customer");
const { requireAdmin } = require("../middleware/auth");
const { notify } = require("../services/notifications");
const { wrap, fail, checkId } = require("../lib/http");

router.get("/admin/moderation", requireAdmin, wrap(async (req, res) => {
  const flagged = { $or: [{ status: "hidden" }, { "reports.0": { $exists: true }, status: "published" }] };
  const posts = await Post.find({ $or: [...flagged.$or, { "comments.reports.0": { $exists: true } }] }).lean();
  const reviews = await Review.find(flagged).lean();
  const items = [];
  const flaggedItem = (x) => x.status !== "removed" && (x.status === "hidden" || x.reports.length > 0);
  for (const p of posts) {
    if (flaggedItem(p)) items.push({ kind: "post", id: p._id, text: `${p.title}: ${p.body}`, photos: p.photos, status: p.status, reasons: p.reports.map((r) => r.reason) });
    for (const c of p.comments.filter(flaggedItem)) {
      items.push({ kind: "comment", id: c._id, postId: p._id, text: c.text, status: c.status, reasons: c.reports.map((r) => r.reason) });
    }
  }
  for (const r of reviews) items.push({ kind: "review", id: r._id, text: r.text, status: r.status, reasons: r.reports.map((x) => x.reason) });
  res.json(items);
}));

// action: approve (restore and clear reports) or remove
router.post("/admin/moderation", requireAdmin, wrap(async (req, res) => {
  const { kind, id, postId, action } = req.body;
  if (!["approve", "remove"].includes(action)) throw fail(400, "Invalid action");
  const doc = kind === "review" ? await Review.findById(checkId(id)) : await Post.findById(checkId(kind === "comment" ? postId : id));
  const target = kind === "comment" ? doc?.comments.id(checkId(id)) : doc;
  if (!target) throw fail(404, "Not found");
  target.status = action === "approve" ? "published" : "removed";
  target.reports = [];
  await doc.save();
  res.json({ ok: true });
}));

router.post("/admin/verify-user", requireAdmin, wrap(async (req, res) => {
  const user = await Customer.findOneAndUpdate({ email: String(req.body.email || "").trim() }, { isVerified: req.body.verified !== false }, { new: true });
  if (!user) throw fail(404, "User not found");
  res.json({ ok: true, isVerified: user.isVerified });
}));

// Only users who turned promotional notifications on receive this.
router.post("/admin/promotions", requireAdmin, wrap(async (req, res) => {
  const title = String(req.body.title || "").trim();
  const message = String(req.body.message || "").trim();
  if (!title || !message) throw fail(400, "Title and message are required");
  let queued = 0;
  for await (const user of Customer.find({ "notificationPreferences.promotions": true }).select("_id").cursor()) {
    if (await notify(String(user._id), "promotion", "promotion", { title, message })) queued++;
  }
  res.json({ queued });
}));

module.exports = router;
