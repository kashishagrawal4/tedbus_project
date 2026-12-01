const { Schema, model } = require("mongoose");
const reviewSchema = new Schema(
  {
    bookingId: { type: String, required: true, unique: true }, // one review per journey
    customerId: { type: String, required: true, index: true },
    customerName: String,
    busId: { type: String, required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, required: true },
    verifiedTraveller: { type: Boolean, default: true },
    status: { type: String, enum: ["published", "hidden", "removed"], default: "published" },
    reports: [{ _id: false, userId: String, reason: String }],
    helpfulBy: [String],
  },
  { timestamps: true }
);
module.exports = model("Reviews", reviewSchema);
