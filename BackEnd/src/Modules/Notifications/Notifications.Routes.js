import { Router } from "express";
import { authenticate } from "../../Middlewares/Authenticate.js";
import { authorizeRole } from "../../Middlewares/AuthorizeRole.js";
import { asyncHandler } from "../../Utils/AsyncHandler.js";
import * as c from "./Notifications.Controller.js";

const router = Router();
router.use(authenticate, authorizeRole("traveller"));

router.get("/", asyncHandler(c.list));
router.post("/read-all", asyncHandler(c.markAllRead));
router.post("/:id/read", asyncHandler(c.markRead));

export default router;
