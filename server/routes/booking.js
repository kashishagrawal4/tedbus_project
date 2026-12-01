const express=require("express")
const router=express.Router();
const bookingController=require("../controller/booking")
const { requireAuth, requireAdmin } = require("../middleware/auth")

router.post("/booking",requireAuth,bookingController.addbooking);
router.get("/booking/:id",requireAuth,bookingController.getBooking);
router.post("/booking/:id/cancel",requireAuth,bookingController.cancelBooking);
router.patch("/booking/:id/schedule",requireAdmin,bookingController.reschedule);
module.exports=router;
