const { Schema, model } = require("mongoose");
const notificationSchema = new Schema(
  {
    customerId: { type: String, required: true, index: true },
    category: { type: String, enum: ["booking", "cancellation", "schedule", "reminder", "promotion", "route"], required: true },
    template: { type: String, required: true },
    params: { type: Object, default: {} },
    title: String, // text in the user's language at the time of sending
    message: String,
    dedupeKey: { type: String, unique: true, sparse: true },
    deliveries: [
      {
        channel: { type: String, enum: ["email", "push"] },
        status: { type: String, enum: ["pending", "sending", "sent", "simulated", "failed"], default: "pending" },
        attempts: { type: Number, default: 0 },
        nextAttemptAt: { type: Date, default: Date.now },
        sentAt: Date,
        lastError: String,
      },
    ],
    readAt: Date,
  },
  { timestamps: true, minimize: false }
);
module.exports = model("Notifications", notificationSchema);
