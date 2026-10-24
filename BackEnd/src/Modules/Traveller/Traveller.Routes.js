import { Router } from "express";
import { authenticate } from "../../Middlewares/Authenticate.js";
import { authorizeRole } from "../../Middlewares/AuthorizeRole.js";
import { validate } from "../../Middlewares/ValidateRequest.js";
import { asyncHandler } from "../../Utils/AsyncHandler.js";
import { preferencesSchema, searchQuerySchema } from "../../Validators/Traveller.Validator.js";
import * as c from "./Traveller.Controller.js";

// Traveller dashboard extras: overview numbers, travel preferences, global search.
const router = Router();
router.use(authenticate, authorizeRole("traveller"));

router.get("/overview", asyncHandler(c.overview));
router.get("/preferences", c.getPreferences);
router.put("/preferences", validate(preferencesSchema), asyncHandler(c.savePreferences));
router.get("/search", validate(searchQuerySchema, "query"), asyncHandler(c.search));

export default router;
