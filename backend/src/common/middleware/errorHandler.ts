import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { sendError } from "../utils/apiResponse.js";

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  console.error("[ErrorHandler]", err);

  if (err instanceof ZodError) {
    return sendError(
      res,
      "Validation error",
      400,
      "VALIDATION_ERROR",
      err.errors.map((e) => ({ field: e.path.join("."), message: e.message }))
    );
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal server error";
  const errorCode = err.errorCode || "INTERNAL_SERVER_ERROR";

  return sendError(res, message, statusCode, errorCode);
}
