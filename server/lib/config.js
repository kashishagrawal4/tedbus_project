const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

// Minimal .env loader (no extra package needed).
const envFile = path.join(__dirname, "..", ".env");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}
if (!process.env.SESSION_SECRET) {
  console.warn("SESSION_SECRET not set: using a temporary one (users must log in again after restart).");
}

module.exports = {
  sessionSecret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
  googleClientId: process.env.GOOGLE_CLIENT_ID || "129421237209-jricn8ed4fgld4glk6k716deq5ebsmpb.apps.googleusercontent.com",
  adminEmails: (process.env.ADMIN_EMAILS || "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean),
  appUrl: process.env.APP_URL || "http://localhost:4200",
};
