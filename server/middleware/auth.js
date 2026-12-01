const token = require("../lib/token");
const Customer = require("../models/customer");
const { adminEmails } = require("../lib/config");

const isAdmin = (user) => adminEmails.includes(String(user.email).toLowerCase());

async function requireAuth(req, res, next) {
  try {
    const data = token.read((req.headers.authorization || "").replace(/^Bearer /, ""));
    if (!data) return res.status(401).json({ error: "Please login to continue" });
    const user = await Customer.findById(data.id);
    if (!user) return res.status(401).json({ error: "Please login to continue" });
    req.user = user;
    req.isAdmin = isAdmin(user);
    next();
  } catch (err) {
    res.status(401).json({ error: "Please login to continue" });
  }
}

const requireAdmin = [requireAuth, (req, res, next) => (req.isAdmin ? next() : res.status(403).json({ error: "Moderators only" }))];

module.exports = { requireAuth, requireAdmin, isAdmin };
