import { Request, Response, NextFunction } from "express";
import { sendError } from "../utils/apiResponse.js";

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user || !req.user.isAdmin) {
    return sendError(res, "Access denied: Administrator privilege required", 403, "FORBIDDEN");
  }
  return next();
}
