import crypto from "crypto";
import { Resend } from "resend";
import { env } from "../../config/env.js";

interface OtpRecord {
  code: string;
  expiresAt: number;
  attempts: number;
}

// In-memory OTP storage with automatic TTL cleanup
// (Can be swapped with Redis in high-scale production)
const otpStore = new Map<string, OtpRecord>();

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

export class OtpService {
  /**
   * Generates a cryptographically secure 6-digit OTP code
   */
  static generateCode(): string {
    return crypto.randomInt(100000, 999999).toString();
  }

  /**
   * Stores an OTP for an email address with a 10-minute expiry
   */
  static storeOtp(email: string, code: string): void {
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
    otpStore.set(email.toLowerCase(), {
      code,
      expiresAt,
      attempts: 0,
    });
  }

  /**
   * Verifies an OTP for an email address
   */
  static verifyOtp(email: string, inputCode: string): { valid: boolean; reason?: string } {
    const key = email.toLowerCase();
    const record = otpStore.get(key);

    if (!record) {
      return { valid: false, reason: "No OTP found or it has expired. Please request a new one." };
    }

    if (Date.now() > record.expiresAt) {
      otpStore.delete(key);
      return { valid: false, reason: "OTP has expired. Please request a new one." };
    }

    record.attempts += 1;
    if (record.attempts > 5) {
      otpStore.delete(key);
      return { valid: false, reason: "Too many failed attempts. Please request a new OTP." };
    }

    if (record.code !== inputCode.trim()) {
      return { valid: false, reason: "Invalid OTP code. Please check and try again." };
    }

    // Success: consume OTP so it cannot be reused
    otpStore.delete(key);
    return { valid: true };
  }

  /**
   * Dispatches the OTP email via Resend (or logs to console in development)
   */
  static async sendEmailOtp(email: string, code: string): Promise<void> {
    this.storeOtp(email, code);

    if (resend && env.RESEND_API_KEY && !env.RESEND_API_KEY.includes("placeholder")) {
      await resend.emails.send({
        from: env.FROM_EMAIL,
        to: email,
        subject: "Your MARCOS Verification Code",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e0e0e0; border-radius: 8px;">
            <h2 style="color: #0b1e36; margin-bottom: 16px;">Organisation Verification Code</h2>
            <p style="color: #4a5568; font-size: 15px;">Use the following 6-digit code to complete your login or registration. This code is valid for 10 minutes:</p>
            <div style="background-color: #f0f4f8; padding: 16px; border-radius: 6px; text-align: center; margin: 24px 0;">
              <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #0b1e36;">${code}</span>
            </div>
            <p style="color: #718096; font-size: 13px;">If you did not request this verification code, please ignore this email.</p>
          </div>
        `,
      });
      console.log(`[OTP] Email sent successfully to ${email}`);
    } else {
      // Development mode fallback
      console.log(`=========================================`);
      console.log(`🔑 [DEV MODE OTP] For email: ${email}`);
      console.log(`🔑 [CODE]: ${code}`);
      console.log(`=========================================`);
    }
  }
}
