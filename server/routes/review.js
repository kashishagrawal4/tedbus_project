const router = require("express").Router();
const Review = require("../models/review");
const Booking = require("../models/booking");
const rules = require("../lib/rules");
const { requireAuth } = require("../middleware/auth");
const { wrap, fail, checkId } = require("../lib/http");

router.get("/reviews/bus/:busId", wrap(async (req, res) => {
  const reviews = await Review.find({ busId: req.params.busId, status: "published" }).sort({ createdAt: -1 }).lean();
  const recent = reviews.slice(0, 10);
  const history = await Review.find({ customerId: { $in: recent.map((r) => r.customerId) } }).lean();
  res.json({
    ...rules.ratingSummary(reviews),
    recent: recent
      .map((r) => ({
        _id: r._id, customerName: r.customerName, rating: r.rating, text: r.text, createdAt: r.createdAt,
        verifiedTraveller: r.verifiedTraveller, helpful: r.helpfulBy.length,
        trusted: rules.isTrustedReviewer(history.filter((h) => h.customerId === r.customerId)),
      }))
      .sort((a, b) => Number(b.trusted) - Number(a.trusted)), // trusted first, then newest
  });
}));

router.post("/reviews", requireAuth, wrap(async (req, res) => {
  const { bookingId, rating, text } = req.body;
  const error = rules.validateReview({ rating, text });
  if (error) throw fail(400, error);
  const booking = await Booking.findOne({ _id: checkId(bookingId), customerId: String(req.user._id) });
  if (!booking) throw fail(404, "Booking not found");
  if (!rules.isJourneyCompleted(booking)) throw fail(403, "You can review only after the journey is completed");
  if (await Review.exists({ bookingId })) throw fail(409, "You already reviewed this journey");
  const review = await Review.create({
    bookingId, rating, text: text.trim(), busId: booking.busId,
    customerId: String(req.user._id), customerName: req.user.name,
  });
  res.status(201).json(review);
}));

router.put("/reviews/:id", requireAuth, wrap(async (req, res) => {
  const { rating, text } = req.body;
  const error = rules.validateReview({ rating, text });
  if (error) throw fail(400, error);
  const review = await Review.findOne({ _id: checkId(req.params.id), customerId: String(req.user._id) });
  if (!review || review.status === "removed") throw fail(404, "Review not found");
  if (!rules.canEditReview(review)) throw fail(403, "Reviews can be edited only within 24 hours");
  review.rating = rating;
  review.text = text.trim();
  await review.save(); // a hidden review stays hidden until a moderator restores it
  res.json(review);
}));

router.post("/reviews/:id/helpful", requireAuth, wrap(async (req, res) => {
  const result = await Review.updateOne(
    { _id: checkId(req.params.id), status: "published", customerId: { $ne: String(req.user._id) } },
    { $addToSet: { helpfulBy: String(req.user._id) } }, { timestamps: false }
  );
  if (!result.matchedCount) throw fail(400, "You cannot vote on this review");
  res.json({ ok: true });
}));

router.post("/reviews/:id/report", requireAuth, wrap(async (req, res) => {
  const review = await Review.findById(checkId(req.params.id));
  if (!review || review.status !== "published") throw fail(404, "Review not found");
  const userId = String(req.user._id);
  if (!review.reports.some((r) => r.userId === userId)) {
    review.reports.push({ userId, reason: String(req.body.reason || "").slice(0, 300) });
    if (review.reports.length >= rules.REPORT_HIDE_THRESHOLD) review.status = "hidden";
    await review.save();
  }
  res.json({ ok: true });
}));

module.exports = router;
