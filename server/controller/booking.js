const Booking = require("../models/booking");
const Bus = require("../models/bus");
const Route = require("../models/route");
const Review = require("../models/review");
const rules = require("../lib/rules");
const { safeNotify } = require("../services/notifications");
const { wrap, fail, checkId } = require("../lib/http");

const details = (b) => ({ from: b.departureDetails.city, to: b.arrivalDetails.city, date: b.departureDetails.date, time: b.departureDetails.time });

function setSchedule(booking, date, time, hours) {
  const departure = { departureDetails: { date, time: Number(time) }, duration: hours };
  const start = rules.departureAt(departure);
  if (!start) throw fail(400, "Invalid travel date or time");
  if (start <= new Date()) throw fail(400, "This bus has already departed. Choose a later date.");
  const end = rules.arrivalAt(departure);
  booking.departureDetails.date = date;
  booking.departureDetails.time = Number(time);
  booking.arrivalDetails.date = rules.istDate(end);
  booking.arrivalDetails.time = String((Number(time) + Number(hours)) % 24);
}

exports.addbooking = wrap(async (req, res) => {
  const body = req.body;
  const bus = await Bus.findById(checkId(body.busId)).lean();
  const route = bus && (await Route.findById(bus.routes).lean());
  if (!route) throw fail(404, "Bus not found");
  const seats = [].concat(body.seats || []).flatMap((s) => String(s).split(",")).map(Number);
  if (!seats.length || seats.some((s) => !Number.isInteger(s) || s < 1) || new Set(seats).size !== seats.length) {
    throw fail(400, "Invalid seats");
  }
  const date = body.departureDetails?.date;
  const taken = await Booking.exists({ busId: body.busId, "departureDetails.date": date, status: { $ne: "cancelled" }, seats: { $in: seats } });
  if (taken) throw fail(409, "One of these seats is already booked");

  // Server controls owner, status, cities, times and duration.
  const data = {
    ...body, seats, customerId: String(req.user._id), email: req.user.email, status: "upcoming",
    bookingDate: rules.istDate(new Date()), duration: String(route.duration),
    departureDetails: { city: route.departureLocation.name },
    arrivalDetails: { city: route.arrivalLocation.name },
  };
  delete data._id;
  setSchedule(data, date, parseInt(bus.departureTime, 10), route.duration);
  const booking = await Booking.create(data);
  await safeNotify(booking.customerId, "booking", "bookingConfirmed", details(booking), `confirmed:${booking._id}`);
  res.status(201).json(booking);
});

exports.getBooking = wrap(async (req, res) => {
  if (req.params.id !== String(req.user._id)) throw fail(403, "Not allowed");
  const bookings = await Booking.find({ customerId: req.params.id }).lean();
  const reviews = await Review.find({ customerId: req.params.id }).lean();
  res.send(bookings.map((b) => {
    const completed = rules.isJourneyCompleted(b);
    const review = reviews.find((r) => r.bookingId === String(b._id));
    const start = rules.departureAt(b);
    return {
      ...b,
      status: b.status === "cancelled" ? "cancelled" : completed ? "completed" : "upcoming",
      canCancel: b.status !== "cancelled" && !!start && start > new Date(),
      canReview: completed && !review,
      review: review ? { _id: review._id, rating: review.rating, text: review.text, status: review.status, canEdit: review.status !== "removed" && rules.canEditReview(review) } : null,
    };
  }));
});

exports.cancelBooking = wrap(async (req, res) => {
  const booking = await Booking.findOne({ _id: checkId(req.params.id), customerId: String(req.user._id) });
  if (!booking) throw fail(404, "Booking not found");
  const start = rules.departureAt(booking);
  if (booking.status === "cancelled" || !start || start <= new Date()) throw fail(400, "This booking cannot be cancelled");
  booking.status = "cancelled";
  await booking.save();
  await safeNotify(booking.customerId, "cancellation", "bookingCancelled", details(booking), `cancelled:${booking._id}`);
  res.json({ ok: true });
});

// Admin: change the departure of one booking and tell the passenger.
exports.reschedule = wrap(async (req, res) => {
  const booking = await Booking.findById(checkId(req.params.id));
  if (!booking || booking.status === "cancelled") throw fail(404, "Active booking not found");
  setSchedule(booking, req.body.date, req.body.time, Number(booking.duration));
  await booking.save();
  await safeNotify(booking.customerId, "schedule", "scheduleChanged", details(booking));
  res.json(booking);
});
