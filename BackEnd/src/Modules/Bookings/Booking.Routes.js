import { Router } from "express";
import { authenticate } from "../../Middlewares/Authenticate.js";
import { authorizeRole } from "../../Middlewares/AuthorizeRole.js";
import { validate } from "../../Middlewares/ValidateRequest.js";
import { asyncHandler } from "../../Utils/AsyncHandler.js";
import { createBookingSchema, updateBookingSchema, confirmBookingSchema } from "../../Validators/Booking.Validator.js";
import * as c from "./Bookings.Controller.js";

// Traveller's own bookings. Agency/admin booking endpoints should be added under their own paths
// (e.g. /api/bookings/agency) with authorizeRole("agency") - this router is traveller-only.
const router = Router();
router.use(authenticate, authorizeRole("traveller"));

router.get("/", asyncHandler(c.list));
router.post("/", validate(createBookingSchema), asyncHandler(c.create));
router.get("/:id", asyncHandler(c.get));
router.patch("/:id", validate(updateBookingSchema), asyncHandler(c.update));
router.delete("/:id", asyncHandler(c.remove));
router.post("/:id/confirm", validate(confirmBookingSchema), asyncHandler(c.confirm));
router.post("/:id/cancel", asyncHandler(c.cancel));
router.get("/:id/itinerary", asyncHandler(c.itinerary));

export default router;
