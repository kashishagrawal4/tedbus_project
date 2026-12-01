// Pure business rules (no database access), so they can be unit tested.
const IST_OFFSET = "+05:30";
const HOUR = 3600 * 1000;
const REVIEW_MIN_CHARS = 20;
const REVIEW_EDIT_WINDOW = 24 * HOUR;
const REPORT_HIDE_THRESHOLD = 3;
const MAX_ATTEMPTS = 5;

function departureAt(booking) {
  const d = booking.departureDetails || {};
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d.date || "");
  const hour = Number(d.time);
  if (!m || !Number.isFinite(hour) || hour < 0 || hour > 23) return null;
  const date = new Date(`${d.date}T${String(Math.floor(hour)).padStart(2, "0")}:00:00${IST_OFFSET}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function arrivalAt(booking) {
  const start = departureAt(booking);
  const hours = Number(booking.duration);
  return start && Number.isFinite(hours) ? new Date(start.getTime() + hours * HOUR) : null;
}

function istDate(date) {
  return new Date(date.getTime() + 5.5 * HOUR).toISOString().slice(0, 10);
}

function isJourneyCompleted(booking, now = new Date()) {
  const end = arrivalAt(booking);
  return booking.status !== "cancelled" && !!end && end <= now;
}

function validateReview({ rating, text }) {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return "Rating must be a whole number from 1 to 5";
  if (typeof text !== "string" || text.trim().length < REVIEW_MIN_CHARS) return `Review must be at least ${REVIEW_MIN_CHARS} characters`;
  if (text.length > 2000) return "Review is too long";
  return null;
}

function canEditReview(review, now = new Date()) {
  return now - new Date(review.createdAt) <= REVIEW_EDIT_WINDOW;
}

// Trusted: at least 3 published reviews, none removed by a moderator, 5+ helpful votes.
function isTrustedReviewer(reviews) {
  const published = reviews.filter((r) => r.status === "published");
  const helpful = published.reduce((n, r) => n + (r.helpfulBy || []).length, 0);
  return published.length >= 3 && helpful >= 5 && !reviews.some((r) => r.status === "removed");
}

function ratingSummary(reviews) {
  const count = reviews.length;
  const average = count ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10 : 0;
  return { average, count };
}

function popularity(post) {
  return (post.likes || []).length * 2 + (post.comments || []).filter((c) => c.status !== "removed").length * 3;
}

// Delay before the next try: 1, 2, 4, 8 minutes. null means give up.
function retryDelay(attempts) {
  return attempts >= MAX_ATTEMPTS ? null : 60 * 1000 * 2 ** (attempts - 1);
}

function allowedChannels(prefs = {}, category) {
  if (category === "promotion" && !prefs.promotions) return [];
  if (category === "reminder" && prefs.reminders === false) return [];
  const channels = [];
  if (prefs.email !== false) channels.push("email");
  if (prefs.push) channels.push("push");
  return channels;
}

module.exports = {
  REVIEW_MIN_CHARS, REPORT_HIDE_THRESHOLD, MAX_ATTEMPTS, departureAt, arrivalAt, istDate,
  isJourneyCompleted, validateReview, canEditReview, isTrustedReviewer, ratingSummary,
  popularity, retryDelay, allowedChannels,
};
