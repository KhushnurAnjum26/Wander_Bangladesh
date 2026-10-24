import { Router } from "express";
import { authenticate } from "../../Middlewares/Authenticate.js";
import { authorizeRole } from "../../Middlewares/AuthorizeRole.js";
import { validate } from "../../Middlewares/ValidateRequest.js";
import { asyncHandler } from "../../Utils/AsyncHandler.js";
import { supportSchema } from "../../Validators/Traveller.Validator.js";
import * as c from "./Support.Controller.js";

const router = Router();
router.use(authenticate, authorizeRole("traveller"));
router.post("/", validate(supportSchema), asyncHandler(c.create));

export default router;
