import { Router } from "express";
import { AuthController } from "./auth.controller.js";
import { requireAuth } from "../../common/middleware/auth.js";

export const authRouter = Router();

// Public routes
authRouter.post("/request-otp", AuthController.requestOtp);
authRouter.post("/verify-email-otp", AuthController.verifyEmailOtp);
authRouter.post("/verify-phone-otp", AuthController.verifyPhoneOtp);

// Authenticated routes
authRouter.get("/me", requireAuth, AuthController.getMe);
authRouter.post("/logout", requireAuth, AuthController.logout);
