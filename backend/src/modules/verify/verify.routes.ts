import { Router, Request, Response } from "express";
import { prisma } from "../../common/prisma.js";
import { sendError, sendSuccess } from "../../common/utils/apiResponse.js";

export const verifyRouter = Router();

verifyRouter.get("/:qrCode", async (req: Request, res: Response) => {
  try {
    const qrParam = req.params.qrCode;
    const qrCode = Array.isArray(qrParam) ? qrParam[0] : qrParam;

    if (!qrCode || typeof qrCode !== "string") {
      return sendError(res, "Verification code is required", 400, "MISSING_CODE");
    }

    const card = await prisma.membershipCard.findUnique({
      where: { qrVerificationCode: qrCode },
      include: {
        membership: {
          include: {
            memberProfile: {
              include: {
                person: true,
                fallenHeroLink: {
                  include: {
                    fallenHeroPerson: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!card) {
      return sendError(res, "Invalid or unrecognized membership verification code", 404, "NOT_FOUND");
    }

    const { membership } = card;
    const { memberProfile } = membership;
    const { person, fallenHeroLink, classification } = memberProfile;

    // Build safe public verification response
    const publicData = {
      isVerified: membership.status === "ACTIVE",
      membershipStatus: membership.status === "ACTIVE" ? "Verified Active Member" : "Suspended",
      cardNumber: card.cardNumber,
      activatedAt: membership.activatedAt,
      memberType: classification === "EX_SERVICEMAN" ? "Ex-Serviceman" : "Family of Fallen Hero",
      memberName: `${person.firstName} ${person.lastName}`.trim(),
      rank: person.rank || null,
      courseYear: person.courseYear || null,
      fallenHeroDetails:
        fallenHeroLink && fallenHeroLink.fallenHeroPerson
          ? {
              heroName: `${fallenHeroLink.fallenHeroPerson.firstName} ${fallenHeroLink.fallenHeroPerson.lastName}`.trim(),
              rank: fallenHeroLink.fallenHeroPerson.rank || null,
            }
          : null,
    };

    return sendSuccess(res, publicData, "Membership verification verified successfully");
  } catch (error) {
    console.error("[VerifyMembership]", error);
    return sendError(res, "Unable to verify membership at this time", 500);
  }
});
