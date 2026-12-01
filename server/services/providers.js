// Email uses the Resend HTTP API; push uses the optional "web-push" package.
// Without keys, delivery is only logged and marked "simulated" (never "sent").
const env = process.env;

async function sendEmail(user, note) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    console.log(`[simulated email] to customer ${user._id}: ${note.title}`);
    return "simulated";
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: [user.email], subject: note.title, text: note.message }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Email provider returned ${res.status}`);
  return "sent";
}

async function sendPush(user, note) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
    console.log(`[simulated push] to customer ${user._id}: ${note.title}`);
    return "simulated";
  }
  const webpush = require("web-push");
  webpush.setVapidDetails(env.VAPID_SUBJECT || "mailto:admin@example.com", env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
  if (!user.pushSubscriptions.length) throw new Error("No browser is subscribed for push");
  const results = await Promise.allSettled(
    user.pushSubscriptions.map((sub) => webpush.sendNotification(sub, JSON.stringify({ title: note.title, body: note.message })))
  );
  const expired = user.pushSubscriptions.filter((_, i) => [404, 410].includes(results[i].reason?.statusCode));
  if (expired.length) {
    await user.updateOne({ $pull: { pushSubscriptions: { endpoint: { $in: expired.map((s) => s.endpoint) } } } });
  }
  if (!results.some((r) => r.status === "fulfilled")) throw new Error("Push delivery failed");
  return "sent";
}

module.exports = { email: sendEmail, push: sendPush };
