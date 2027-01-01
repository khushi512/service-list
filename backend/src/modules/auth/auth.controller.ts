import { Request, Response, NextFunction } from "express";
import { AuthService } from "./auth.service.js";
import { sendOtpSchema, verifyEmailOtpSchema, verifyPhoneOtpSchema } from "./auth.schema.js";
import { sendSuccess } from "../../common/utils/apiResponse.js";

export class AuthController {
  /**
   * POST /api/v1/auth/request-otp
   */
  static async requestOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = sendOtpSchema.parse(req.body);
      const result = await AuthService.requestOtp(parsed.identifier, parsed.type);
      return sendSuccess(res, result, result.message);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * POST /api/v1/auth/verify-email-otp
   */
  static async verifyEmailOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = verifyEmailOtpSchema.parse(req.body);
      const ip = req.ip || req.socket.remoteAddress;
      const result = await AuthService.verifyEmailOtp(
        parsed.email,
        parsed.code,
        parsed.deviceId,
        parsed.deviceName,
        ip
      );
      return sendSuccess(res, result, "Verification successful. Welcome to MARCOS.");
    } catch (error) {
      return next(error);
    }
  }

  /**
   * POST /api/v1/auth/verify-phone-otp
   */
  static async verifyPhoneOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = verifyPhoneOtpSchema.parse(req.body);
      const ip = req.ip || req.socket.remoteAddress;
      const result = await AuthService.verifyPhoneOtp(
        parsed.phone,
        parsed.code,
        parsed.deviceId,
        parsed.deviceName,
        ip
      );
      return sendSuccess(res, result, "Verification successful. Welcome to MARCOS.");
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/v1/auth/me (Protected)
   */
  static async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      const accountId = req.user!.accountId;
      const user = await AuthService.getCurrentUser(accountId);
      return sendSuccess(res, user, "User profile loaded");
    } catch (error) {
      return next(error);
    }
  }

  /**
   * POST /api/v1/auth/logout (Protected)
   */
  static async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const sessionJti = req.user!.sessionJti;
      const result = await AuthService.logout(sessionJti);
      return sendSuccess(res, result, "Logged out successfully");
    } catch (error) {
      return next(error);
    }
  }
}
