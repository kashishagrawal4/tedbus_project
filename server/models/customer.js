const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const customerSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  googleId: {
    type: String,
    required: false,
  },
  age: {
    type: Number,
    required: false,
  },
  gender: {
    type: String,
    required: false,
  },
  email: {
    type: String,
    required: true,
  },
  password: {
  type: String,
  required: false,
  select: false
},
  dateOfBirth: {
    type: String,
    required: false,
  },
  profilePicture: {
    type: String,
    required: false,
  },
  isVerified: { type: Boolean, default: false }, // granted by a moderator
  language: { type: String, enum: ["en", "hi", "mr"] },
  notificationPreferences: {
    email: { type: Boolean, default: true },
    push: { type: Boolean, default: false },
    reminders: { type: Boolean, default: true },
    promotions: { type: Boolean, default: false },
  },
  pushSubscriptions: { type: [Object], default: [] },
});

module.exports=mongoose.model("Customers",customerSchema)