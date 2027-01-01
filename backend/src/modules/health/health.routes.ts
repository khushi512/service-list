import { Router, Request, Response } from "express";
import { sendSuccess } from "../../common/utils/apiResponse.js";

export const healthRouter = Router();

healthRouter.get("/", (_req: Request, res: Response) => {
  return sendSuccess(res, {
    status: "ok",
    service: "marcos-backend",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
  }, "Service is operational");
});
