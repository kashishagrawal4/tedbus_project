const mongoose = require("mongoose");
// Wraps async handlers so errors become JSON responses instead of crashing.
exports.wrap = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    if (err.name === "ValidationError" || err.name === "CastError") return res.status(400).json({ error: err.message });
    if (err.code === 11000) return res.status(409).json({ error: "Already exists" });
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
};
exports.fail = (status, message) => Object.assign(new Error(message), { status });
exports.checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw exports.fail(400, "Invalid id");
  return id;
};
