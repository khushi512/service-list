import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { prisma } from "../prisma.js";
import { sendError } from "../utils/apiResponse.js";

export interface AuthenticatedUser {
  accountId: string;
  sessionJti: string;
  isAdmin: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

interface JwtPayload {
  accountId: string;
  jti: string;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return sendError(res, "Authentication token required", 401, "UNAUTHORIZED");
    }

    const token = authHeader.split(" ")[1];
    let decoded: JwtPayload;

    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    } catch {
      return sendError(res, "Invalid or expired token", 401, "INVALID_TOKEN");
    }

    if (!decoded.accountId || !decoded.jti) {
      return sendError(res, "Malformed token payload", 401, "INVALID_TOKEN");
    }

    // Single-device session verification
    const session = await prisma.accountSession.findUnique({
      where: { tokenJti: decoded.jti },
      include: {
        account: {
          include: {
            adminRole: true,
          },
        },
      },
    });

    if (!session || !session.isActive) {
      return sendError(
        res,
        "Your session has ended because a new login was detected on another device",
        401,
        "SESSION_TERMINATED"
      );
    }

    if (session.account.status === "SUSPENDED") {
      return sendError(
        res,
        "Your account access has been temporarily suspended by an administrator",
        403,
        "ACCOUNT_SUSPENDED"
      );
    }

    // Update lastActiveAt asynchronously
    prisma.accountSession
      .update({
        where: { id: session.id },
        data: { lastActiveAt: new Date() },
      })
      .catch((err) => console.error("Error updating session timestamp:", err));

    req.user = {
      accountId: session.accountId,
      sessionJti: session.tokenJti,
      isAdmin: Boolean(session.account.adminRole),
    };

    return next();
  } catch (error) {
    return next(error);
  }
}
