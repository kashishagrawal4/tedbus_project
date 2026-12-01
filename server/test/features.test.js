const test = require("node:test");
const assert = require("node:assert");
process.env.SESSION_SECRET = "test-secret";
const express = require("express");
const rules = require("../lib/rules");
const token = require("../lib/token");
const { render } = require("../services/templates");
const maps = require("../services/maps");
const Customer = require("../models/customer");
const Booking = require("../models/booking");
const Review = require("../models/review");
const Notification = require("../models/notification");
const providers = require("../services/providers");

const trip = (date, status = "upcoming") => ({ status, busId: "b1", duration: "5", departureDetails: { date, time: 10 } });

test("journey completion", () => {
  const now = new Date("2026-01-10T14:59:00+05:30");
  assert.equal(rules.isJourneyCompleted(trip("2026-01-10"), now), false);
  assert.equal(rules.isJourneyCompleted(trip("2026-01-10"), new Date("2026-01-10T15:00:00+05:30")), true);
  assert.equal(rules.isJourneyCompleted(trip("2026-01-09", "cancelled"), now), false);
  assert.equal(rules.isJourneyCompleted(trip("bad"), now), false);
});

test("review rules", () => {
  assert.ok(rules.validateReview({ rating: 6, text: "x".repeat(30) }));
  assert.ok(rules.validateReview({ rating: 4.5, text: "x".repeat(30) }));
  assert.ok(rules.validateReview({ rating: 4, text: "short      " }));
  assert.equal(rules.validateReview({ rating: 4, text: "x".repeat(20) }), null);
  const created = new Date("2026-01-01T00:00:00Z");
  assert.equal(rules.canEditReview({ createdAt: created }, new Date("2026-01-02T00:00:00Z")), true);
  assert.equal(rules.canEditReview({ createdAt: created }, new Date("2026-01-02T00:00:01Z")), false);
});

test("retry, preferences, language fallback", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(rules.retryDelay), [60000, 120000, 240000, 480000, null]);
  assert.deepEqual(rules.allowedChannels({ email: true, push: true, promotions: false }, "promotion"), []);
  assert.deepEqual(rules.allowedChannels({ email: true, push: false, reminders: false }, "reminder"), []);
  assert.equal(render("mr", "scheduleChanged", {}).title, "Schedule changed");
  assert.equal(render("xx", "bookingConfirmed", {}).title, "Booking confirmed");
});

test("session token rejects tampering and expiry", () => {
  const good = token.issue("abc");
  assert.equal(token.read(good).id, "abc");
  assert.equal(token.read(good.slice(0, -2) + "zz"), null);
  assert.equal(token.read(token.issue("abc", -1)), null);
});

test("map response parsing and validation", () => {
  const [t] = maps.fromTomTom({ routes: [{ summary: { lengthInMeters: 2000, travelTimeInSeconds: 600, trafficDelayInSeconds: 200 }, legs: [{ points: [{ latitude: 1, longitude: 2 }] }] }] });
  assert.equal(t.congestion, "heavy");
  assert.deepEqual(t.path, [[1, 2]]);
  const [o] = maps.fromOsrm({ routes: [{ distance: 1000, duration: 60, geometry: { coordinates: [[2, 1]] } }] });
  assert.equal(o.delayMin, null);
  assert.deepEqual(o.path, [[1, 2]]);
  assert.throws(() => maps.checkPoints([{ lat: 1, lon: 1 }]));
});

test("review API: completed journeys only, one per journey", async (t) => {
  const userId = "507f1f77bcf86cd799439011";
  const bookingId = "507f1f77bcf86cd799439012";
  let booking = trip("2999-01-01");
  let exists = false;
  t.mock.method(Customer, "findById", async () => ({ _id: userId, name: "A", email: "a@x.com" }));
  t.mock.method(Booking, "findOne", async () => booking);
  t.mock.method(Review, "exists", async () => exists);
  t.mock.method(Review, "create", async (d) => d);
  const app = express();
  app.use(express.json());
  for (const name of ["review", "community", "admin", "notification", "planner", "booking"]) app.use(require(`../routes/${name}`));
  const server = app.listen(0);
  t.after(() => server.close());
  const call = (path, body, auth = true) => fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    method: "POST", body: JSON.stringify(body),
    headers: { "Content-Type": "application/json", ...(auth ? { Authorization: `Bearer ${token.issue(userId)}` } : {}) },
  });
  const body = { bookingId, rating: 5, text: "A comfortable and punctual journey." };
  for (const path of ["/reviews", "/booking", "/community/posts", "/admin/promotions"]) {
    assert.equal((await call(path, {}, false)).status, 401, path);
  }
  assert.equal((await call("/admin/promotions", {})).status, 403);
  assert.equal((await call("/reviews", body)).status, 403);
  booking = trip("2020-01-01");
  assert.equal((await call("/reviews", body)).status, 201);
  exists = true;
  assert.equal((await call("/reviews", body)).status, 409);
});

test("failed delivery is retried, then marked failed", async (t) => {
  const { processQueue } = require("../services/notifications");
  let saved;
  const delivery = { _id: "d", channel: "email", status: "pending", attempts: 0, nextAttemptAt: new Date(0) };
  const note = { _id: "n", customerId: "u", category: "booking", deliveries: [delivery] };
  t.mock.method(Notification, "find", () => ({ limit: async () => [note] }));
  t.mock.method(Notification, "updateOne", async (q, u) => { saved = u.$set; return { modifiedCount: 1 }; });
  t.mock.method(Customer, "findById", async () => ({ notificationPreferences: { email: true } }));
  t.mock.method(providers, "email", async () => { throw new Error("down"); });
  await processQueue();
  assert.equal(saved["deliveries.$.status"], "pending");
  assert.equal(saved["deliveries.$.attempts"], 1);
  delivery.attempts = 4;
  await processQueue();
  assert.equal(saved["deliveries.$.status"], "failed");
});
