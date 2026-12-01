const { Schema, model } = require("mongoose");
const place = { _id: false, name: String, lat: Number, lon: Number };
const savedRouteSchema = new Schema(
  {
    customerId: { type: String, required: true, index: true },
    name: { type: String, required: true, maxlength: 100 },
    points: { type: [place], required: true },
    useCount: { type: Number, default: 0 },
    alerts: { type: Boolean, default: false },
    lastDelayMinutes: Number,
  },
  { timestamps: true }
);
module.exports = model("SavedRoutes", savedRouteSchema);
