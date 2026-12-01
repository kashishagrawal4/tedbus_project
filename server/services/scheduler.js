const Booking = require("../models/booking");
const SavedRoute = require("../models/savedroute");
const { processQueue, notify } = require("./notifications");
const { directions } = require("./maps");
const { departureAt, istDate } = require("../lib/rules");

// Sends one reminder for each journey leaving in the next 24 hours.
async function sendReminders() {
  const now = new Date();
  const dates = [istDate(now), istDate(new Date(now.getTime() + 86400000))];
  const bookings = await Booking.find({ status: "upcoming", "departureDetails.date": { $in: dates } }).lean();
  for (const b of bookings) {
    const start = departureAt(b);
    if (start && start > now && start - now <= 86400000) {
      await notify(b.customerId, "reminder", "journeyReminder", {
        from: b.departureDetails.city, to: b.arrivalDetails.city, date: b.departureDetails.date, time: b.departureDetails.time,
      }, `reminder:${b._id}:${b.departureDetails.date}:${b.departureDetails.time}`);
    }
  }
}

// Alerts users when traffic delay on a saved route changes by 10+ minutes.
async function checkRoutes() {
  if (!process.env.TOMTOM_API_KEY) return;
  const saved = await SavedRoute.find({ alerts: true }).sort({ updatedAt: 1 }).limit(20);
  for (const route of saved) {
    try {
      const result = await directions(route.points.map((p) => ({ lat: p.lat, lon: p.lon })));
      const delay = Math.round(result.routes[0].delayMin);
      const previous = route.lastDelayMinutes;
      if (previous != null && Math.abs(delay - previous) >= 10) {
        await notify(route.customerId, "route", "routeUpdate", { name: route.name, delay, previous });
      }
      route.lastDelayMinutes = delay;
      route.markModified("lastDelayMinutes");
      route.updatedAt = new Date(); // rotate through all saved routes
      await route.save();
    } catch (err) {
      console.error("route check failed:", err.message);
    }
  }
}

function every(ms, job) {
  let running = false;
  setInterval(async () => {
    if (running) return;
    running = true;
    try { await job(); } catch (err) { console.error(err.message); }
    running = false;
  }, ms);
}

exports.start = () => {
  every(30 * 1000, processQueue);
  every(5 * 60 * 1000, sendReminders);
  every(10 * 60 * 1000, checkRoutes);
};
