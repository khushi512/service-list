import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler } from "./common/middleware/errorHandler.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { verifyRouter } from "./modules/verify/verify.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";

export const app = express();

// Security and utility middleware
app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Root Route
app.get("/", (_req, res) => {
  res.json({
    name: "Private Organisation Membership API",
    version: "1.0.0",
    docs: `${env.API_PREFIX}/health`,
  });
});

// Modular Routes Mounts
app.use(`${env.API_PREFIX}/health`, healthRouter);
app.use(`${env.API_PREFIX}/auth`, authRouter);
app.use(`${env.API_PREFIX}/verify`, verifyRouter);

// Global Error Handler
app.use(errorHandler);
