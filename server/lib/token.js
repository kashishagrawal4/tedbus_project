const crypto = require("crypto");
const { sessionSecret } = require("./config");
const sign = (data) => crypto.createHmac("sha256", sessionSecret).update(data).digest("base64url");

exports.issue = (id, ttlSeconds = 7 * 86400) => {
  const body = Buffer.from(JSON.stringify({ id, exp: Math.floor(Date.now() / 1000) + ttlSeconds })).toString("base64url");
  return `${body}.${sign(body)}`;
};

exports.read = (token) => {
  const [body, mac] = String(token || "").split(".");
  if (!body || !mac) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  const data = JSON.parse(Buffer.from(body, "base64url").toString());
  return data.exp > Date.now() / 1000 ? data : null;
};
