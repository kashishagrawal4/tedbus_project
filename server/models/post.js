const { Schema, model } = require("mongoose");
const report = { _id: false, userId: String, reason: String };
const postSchema = new Schema(
  {
    authorId: { type: String, required: true, index: true },
    authorName: String,
    type: { type: String, enum: ["story", "tip", "forum"], required: true },
    category: { type: String, enum: ["routes", "destinations", "advice"], required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    body: { type: String, required: true, trim: true, maxlength: 5000 },
    photos: [String],
    likes: [String],
    comments: [
      {
        authorId: String,
        authorName: String,
        text: { type: String, required: true, maxlength: 1000 },
        status: { type: String, enum: ["published", "hidden", "removed"], default: "published" },
        reports: [report],
        createdAt: { type: Date, default: Date.now },
      },
    ],
    reports: [report],
    status: { type: String, enum: ["published", "hidden", "removed"], default: "published" },
  },
  { timestamps: true }
);
module.exports = model("Posts", postSchema);
