import { Router } from "express";
import { authenticate } from "../../Middlewares/Authenticate.js";
import { authorizeRole } from "../../Middlewares/AuthorizeRole.js";
import { validate } from "../../Middlewares/ValidateRequest.js";
import { asyncHandler } from "../../Utils/AsyncHandler.js";
import { addMethodSchema } from "../../Validators/Payment.Validator.js";
import * as c from "./Payments.Controller.js";

const router = Router();
router.use(authenticate, authorizeRole("traveller"));

router.get("/wallet", asyncHandler(c.wallet));
router.get("/transactions", asyncHandler(c.listTransactions));
router.get("/transactions/:id", asyncHandler(c.getTransaction));
router.get("/transactions/:id/receipt", asyncHandler(c.receipt));

router.get("/methods", asyncHandler(c.listMethods));
router.post("/methods", validate(addMethodSchema), asyncHandler(c.addMethod));
router.post("/methods/:id/default", asyncHandler(c.setDefaultMethod));
router.delete("/methods/:id", asyncHandler(c.removeMethod));

export default router;
