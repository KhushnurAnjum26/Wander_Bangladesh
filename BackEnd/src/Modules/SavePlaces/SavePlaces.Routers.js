import { Router } from "express";
import { authenticate } from "../../Middlewares/Authenticate.js";
import { authorizeRole } from "../../Middlewares/AuthorizeRole.js";
import { validate } from "../../Middlewares/ValidateRequest.js";
import { asyncHandler } from "../../Utils/AsyncHandler.js";
import { savePlaceSchema } from "../../Validators/Traveller.Validator.js";
import * as c from "./SavedPlaces.Controller.js";

const router = Router();
router.use(authenticate, authorizeRole("traveller"));

router.get("/", asyncHandler(c.list));
router.get("/available", asyncHandler(c.available)); // before "/:id" so it is never read as an id
router.post("/", validate(savePlaceSchema), asyncHandler(c.save));
router.delete("/:id", asyncHandler(c.remove));

export default router;
