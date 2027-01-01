import { z } from "zod";

export const sendOtpSchema = z.object({
  identifier: z.string().min(3, "Identifier must be a valid email or phone number"),
  type: z.enum(["email", "phone"]),
});

export const verifyEmailOtpSchema = z.object({
  email: z.string().email("Invalid email address"),
  code: z.string().length(6, "Verification code must be 6 digits"),
  deviceId: z.string().optional().default("unknown-device"),
  deviceName: z.string().optional().default("Mobile Device"),
});

export const verifyPhoneOtpSchema = z.object({
  phone: z.string().min(10, "Invalid mobile phone number"),
  code: z.string().min(4, "Invalid verification code"),
  deviceId: z.string().optional().default("unknown-device"),
  deviceName: z.string().optional().default("Mobile Device"),
});

export type SendOtpInput = z.infer<typeof sendOtpSchema>;
export type VerifyEmailOtpInput = z.infer<typeof verifyEmailOtpSchema>;
export type VerifyPhoneOtpInput = z.infer<typeof verifyPhoneOtpSchema>;
