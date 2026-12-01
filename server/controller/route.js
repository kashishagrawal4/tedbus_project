
const Route = require("../models/route");
const Bus = require("../models/bus");
const Booking = require("../models/booking");

exports.getoneroute = async (req, res) => {
    try {
        const departure = req.params.departure;
        const arrival = req.params.arrival;
        const date = req.params.date;

        const route = await Route.findOne({
            "departureLocation.name": {
                $regex: `^${departure}$`,
                $options: "i"
            },
            "arrivalLocation.name": {
                $regex: `^${arrival}$`,
                $options: "i"
            }
        }).lean();

        if (!route) {
            return res.status(404).json({
                error: "Route not found"
            });
        }

        // Find buses for this route
        const matchedbuses = await Bus.find({
            routes: route._id
        }).lean();

        const bookings = await Booking.find().lean();

        const busidwithseatobj = {};

        for (const bus of matchedbuses) {
            let currentbusseats = [];

            const busbooking = bookings.filter((booking) => {
                return (
                    booking.status !== "cancelled" &&
                    booking.departureDetails?.date === date &&
                    booking.busId?.toString() === bus._id.toString()
                );
            });

            busbooking.forEach((booking) => {
                currentbusseats = [
                    ...currentbusseats,
                    ...(booking.seats || [])
                ];
            });

            busidwithseatobj[bus._id.toString()] = currentbusseats;
        }

        return res.status(200).json({
            route: route,
            matchedBuses: matchedbuses,
            busidwithseatobj: busidwithseatobj
        });

    } catch (error) {
        console.error("Bus Route API Error:", error);

        return res.status(500).json({
            error: "Unable to fetch buses",
            details: error.message
        });
    }
};
