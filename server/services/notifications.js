const Notification = require("../models/notification");
const Customer = require("../models/customer");
const providers = require("./providers");
const { render } = require("./templates");
const { retryDelay, allowedChannels } = require("../lib/rules");

// Saves to history and queues delivery. Booking messages always appear in history;
// promotions are skipped completely if the user opted out.
async function notify(customerId, category, template, params = {}, dedupeKey) {
  const user = await Customer.findById(customerId);
  if (!user) return null;
  if (category === "promotion" && !user.notificationPreferences?.promotions) return null;
  const doc = {
    customerId: String(user._id), category, template, params,
    ...render(user.language, template, params),
    deliveries: allowedChannels(user.notificationPreferences, category).map((channel) => ({ channel })),
  };
  if (dedupeKey) doc.dedupeKey = dedupeKey;
  try {
    return await Notification.create(doc);
  } catch (err) {
    if (err.code === 11000) return null; // already created
    throw err;
  }
}

// A notification failure must never break a booking.
const safeNotify = (...args) => notify(...args).catch((err) => console.error("notify failed:", err.message));

async function deliver(note, delivery) {
  // Atomic claim so the same delivery is not sent twice.
  const claim = await Notification.updateOne(
    { _id: note._id, deliveries: { $elemMatch: { _id: delivery._id, status: "pending" } } },
    { $set: { "deliveries.$.status": "sending" } }
  );
  if (!claim.modifiedCount) return;
  const attempts = delivery.attempts + 1;
  const update = { "deliveries.$.attempts": attempts };
  try {
    const user = await Customer.findById(note.customerId);
    if (!user) throw new Error("User not found");
    // Respect preferences changed after the message was queued.
    if (!allowedChannels(user.notificationPreferences, note.category).includes(delivery.channel)) {
      Object.assign(update, { "deliveries.$.status": "failed", "deliveries.$.lastError": "Turned off by user" });
    } else {
      update["deliveries.$.status"] = await providers[delivery.channel](user, note);
      update["deliveries.$.sentAt"] = new Date();
    }
  } catch (err) {
    const wait = retryDelay(attempts);
    update["deliveries.$.status"] = wait === null ? "failed" : "pending";
    update["deliveries.$.nextAttemptAt"] = new Date(Date.now() + (wait || 0));
    update["deliveries.$.lastError"] = err.message;
  }
  await Notification.updateOne({ _id: note._id, "deliveries._id": delivery._id }, { $set: update });
}

async function processQueue() {
  const due = { status: "pending", nextAttemptAt: { $lte: new Date() } };
  const notes = await Notification.find({ deliveries: { $elemMatch: due } }).limit(50);
  for (const note of notes) {
    for (const d of note.deliveries) {
      if (d.status === "pending" && d.nextAttemptAt <= new Date()) await deliver(note, d);
    }
  }
}

module.exports = { notify, safeNotify, processQueue };
