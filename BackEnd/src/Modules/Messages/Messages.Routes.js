import { Router } from "express";
import { authenticate } from "../../Middlewares/Authenticate.js";
import { authorizeRole } from "../../Middlewares/AuthorizeRole.js";
import { validate } from "../../Middlewares/ValidateRequest.js";
import { asyncHandler } from "../../Utils/AsyncHandler.js";
import { composeSchema, replySchema } from "../../Validators/Message.Validator.js";
import * as c from "./Messages.controller.js";

const router = Router();
router.use(authenticate, authorizeRole("traveller"));

router.get("/conversations", asyncHandler(c.list));
router.post("/conversations", validate(composeSchema), asyncHandler(c.compose));
router.get("/recipients", asyncHandler(c.recipients));
router.get("/conversations/:id", asyncHandler(c.open));
router.post("/conversations/:id/messages", validate(replySchema), asyncHandler(c.reply));
router.delete("/conversations/:id", asyncHandler(c.remove));

export default router;
