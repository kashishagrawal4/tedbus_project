const router = require("express").Router();
const Post = require("../models/post");
const Booking = require("../models/booking");
const Review = require("../models/review");
const rules = require("../lib/rules");
const token = require("../lib/token");
const { requireAuth } = require("../middleware/auth");
const { wrap, fail, checkId } = require("../lib/http");

const PHOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

// Posting permission: verified by a moderator, an admin, or at least one completed journey.
async function canPost(req) {
  if (req.user.isVerified || req.isAdmin) return true;
  const bookings = await Booking.find({ customerId: String(req.user._id) }).lean();
  return bookings.some((b) => rules.isJourneyCompleted(b));
}

// Never expose reporter or liker ids.
function view(post, viewerId) {
  return {
    _id: String(post._id), authorName: post.authorName, type: post.type, category: post.category,
    title: post.title, body: post.body, photos: post.photos, createdAt: post.createdAt,
    likeCount: post.likes.length, liked: !!viewerId && post.likes.includes(viewerId),
    comments: post.comments.filter((c) => c.status === "published")
      .map((c) => ({ _id: String(c._id), authorName: c.authorName, text: c.text, createdAt: c.createdAt })),
    score: rules.popularity({ likes: post.likes, comments: post.comments.filter((c) => c.status === "published") }),
  };
}
const viewerOf = (req) => {
  try { return token.read((req.headers.authorization || "").replace(/^Bearer /, ""))?.id; } catch { return null; }
};

async function findPublished(id) {
  const post = await Post.findOne({ _id: checkId(id), status: "published" });
  if (!post) throw fail(404, "Post not found");
  return post;
}

router.get("/community/posts", wrap(async (req, res) => {
  const filter = { status: "published" };
  if (["story", "tip", "forum"].includes(req.query.type)) filter.type = req.query.type;
  if (["routes", "destinations", "advice"].includes(req.query.category)) filter.category = req.query.category;
  // "popular" ranks the latest 200 posts.
  const posts = await Post.find(filter).sort({ createdAt: -1 }).limit(200).lean();
  let list = posts.map((p) => view(p, viewerOf(req)));
  if (req.query.sort === "popular") list.sort((a, b) => b.score - a.score);
  res.json(list.slice(0, 50));
}));

router.get("/community/posts/:id", wrap(async (req, res) => {
  res.json(view(await findPublished(req.params.id), viewerOf(req)));
}));

router.get("/community/permission", requireAuth, wrap(async (req, res) => {
  res.json({ canPost: await canPost(req) });
}));

router.post("/community/posts", requireAuth, wrap(async (req, res) => {
  if (!(await canPost(req))) throw fail(403, "Only verified users can post");
  const { type, category, title, body, photos = [] } = req.body;
  if (!Array.isArray(photos) || photos.length > 3 || !photos.every((p) => typeof p === "string" && p.length <= 700000 && PHOTO.test(p))) {
    throw fail(400, "Up to 3 JPG, PNG or WebP photos, 500 KB each");
  }
  const post = await Post.create({ type, category, title, body, photos, authorId: String(req.user._id), authorName: req.user.name });
  res.status(201).json(view(post, String(req.user._id)));
}));

router.post("/community/posts/:id/like", requireAuth, wrap(async (req, res) => {
  const post = await findPublished(req.params.id);
  const userId = String(req.user._id);
  const change = post.likes.includes(userId) ? { $pull: { likes: userId } } : { $addToSet: { likes: userId } };
  const updated = await Post.findByIdAndUpdate(post._id, change, { new: true });
  res.json(view(updated, userId));
}));

// Any logged-in user may comment; creating posts needs verification.
router.post("/community/posts/:id/comments", requireAuth, wrap(async (req, res) => {
  const post = await findPublished(req.params.id);
  const text = String(req.body.text || "").trim();
  if (!text) throw fail(400, "Comment is empty");
  post.comments.push({ authorId: String(req.user._id), authorName: req.user.name, text });
  await post.save();
  res.status(201).json(view(post, String(req.user._id)));
}));

function addReport(target, req) {
  const userId = String(req.user._id);
  if (target.reports.some((r) => r.userId === userId)) return;
  target.reports.push({ userId, reason: String(req.body.reason || "").slice(0, 300) });
  if (target.reports.length >= rules.REPORT_HIDE_THRESHOLD) target.status = "hidden";
}

router.post("/community/posts/:id/report", requireAuth, wrap(async (req, res) => {
  const post = await findPublished(req.params.id);
  addReport(post, req);
  await post.save();
  res.json({ ok: true });
}));

router.post("/community/posts/:id/comments/:commentId/report", requireAuth, wrap(async (req, res) => {
  const post = await findPublished(req.params.id);
  const comment = post.comments.id(checkId(req.params.commentId));
  if (!comment || comment.status !== "published") throw fail(404, "Comment not found");
  addReport(comment, req);
  await post.save();
  res.json({ ok: true });
}));

router.get("/me/activity", requireAuth, wrap(async (req, res) => {
  const userId = String(req.user._id);
  const posts = await Post.find({ authorId: userId }).sort({ createdAt: -1 }).lean();
  const commented = await Post.find({ "comments.authorId": userId, status: "published" }).lean();
  const reviews = await Review.find({ customerId: userId }).sort({ createdAt: -1 }).lean();
  res.json({
    trusted: rules.isTrustedReviewer(reviews),
    posts: posts.map((p) => ({ _id: p._id, title: p.title, status: p.status, likes: p.likes.length, comments: p.comments.length, score: rules.popularity(p) })),
    comments: commented.flatMap((p) => p.comments.filter((c) => c.authorId === userId && c.status === "published")
      .map((c) => ({ postId: p._id, postTitle: p.title, text: c.text, createdAt: c.createdAt }))),
    reviews: reviews.map((r) => ({ rating: r.rating, text: r.text, status: r.status, createdAt: r.createdAt })),
  });
}));

module.exports = router;
