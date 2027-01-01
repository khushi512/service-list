import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default("5000"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  API_PREFIX: z.string().default("/api/v1"),
  CORS_ORIGIN: z.string().default("*"),
  DATABASE_URL: z.string().optional().default("postgresql://postgres:postgres@localhost:5432/marcos_db?schema=public"),
  JWT_SECRET: z.string().default("dev-secret-key-replace-in-production"),
  JWT_EXPIRES_IN: z.string().default("30d"),
  RAZORPAY_KEY_ID: z.string().default("rzp_test_placeholder"),
  RAZORPAY_KEY_SECRET: z.string().default("placeholder"),
  RAZORPAY_WEBHOOK_SECRET: z.string().default("placeholder"),
  MEMBERSHIP_FEE_PAISE: z.coerce.number().default(100000),
  RESEND_API_KEY: z.string().default(""),
  FROM_EMAIL: z.string().default("onboarding@resend.dev"),
  AWS_REGION: z.string().default("ap-south-1"),
  AWS_ACCESS_KEY_ID: z.string().default(""),
  AWS_SECRET_ACCESS_KEY: z.string().default(""),
  AWS_S3_BUCKET_NAME: z.string().default("marcos-storage"),
  AWS_S3_PUBLIC_URL: z.string().default(""),
  QR_VERIFICATION_BASE_URL: z.string().default("http://localhost:5000/api/v1/verify"),
});

export const env = envSchema.parse(process.env);
