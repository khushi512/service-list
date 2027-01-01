import crypto from "crypto";
import jwt from "jsonwebtoken";
import { prisma } from "../../common/prisma.js";
import { env } from "../../config/env.js";
import { OtpService } from "./otp.service.js";

export class AuthService {
  /**
   * Request OTP for email or phone
   */
  static async requestOtp(identifier: string, type: "email" | "phone") {
    const cleanIdentifier = identifier.trim().toLowerCase();

    if (type === "email") {
      const code = OtpService.generateCode();
      await OtpService.sendEmailOtp(cleanIdentifier, code);
      return {
        message: `Verification code sent to ${cleanIdentifier}`,
        type: "email",
      };
    } else {
      // For phone, in dev mode or before production SMS gateway
      const code = OtpService.generateCode();
      OtpService.storeOtp(cleanIdentifier, code);
      console.log(`=========================================`);
      console.log(`📱 [PHONE OTP] For number: ${cleanIdentifier}`);
      console.log(`📱 [CODE]: ${code}`);
      console.log(`=========================================`);
      return {
        message: `Verification code sent to ${cleanIdentifier}`,
        type: "phone",
      };
    }
  }

  /**
   * Complete login or registration with email OTP
   * Enforces single active session per account
   */
  static async verifyEmailOtp(
    email: string,
    code: string,
    deviceId: string,
    deviceName: string,
    ipAddress?: string
  ) {
    const cleanEmail = email.trim().toLowerCase();
    const verification = OtpService.verifyOtp(cleanEmail, code);

    if (!verification.valid) {
      throw new Error(verification.reason || "Invalid verification code");
    }

    // Find or create account
    let account = await prisma.account.findUnique({
      where: { email: cleanEmail },
      include: {
        adminRole: true,
        memberProfile: {
          include: {
            person: true,
            membership: true,
          },
        },
        applications: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!account) {
      account = await prisma.account.create({
        data: {
          email: cleanEmail,
          status: "PENDING",
        },
        include: {
          adminRole: true,
          memberProfile: {
            include: {
              person: true,
              membership: true,
            },
          },
          applications: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      });
    }

    if (account.status === "SUSPENDED") {
      throw new Error("Your account access has been suspended by an administrator");
    }

    // SINGLE DEVICE SESSION ENFORCEMENT:
    // Invalidate any previously active sessions for this account
    await prisma.accountSession.updateMany({
      where: {
        accountId: account.id,
        isActive: true,
      },
      data: {
        isActive: false,
      },
    });

    // Create new session token ID (JTI)
    const tokenJti = crypto.randomUUID();

    // Sign JWT with account ID and session JTI
    const token = jwt.sign(
      {
        accountId: account.id,
        jti: tokenJti,
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as any }
    );

    // Save the new active session in the database
    await prisma.accountSession.create({
      data: {
        accountId: account.id,
        tokenJti,
        deviceId,
        deviceName,
        ipAddress,
        isActive: true,
      },
    });

    const latestApplication = account.applications[0] || null;

    return {
      token,
      account: {
        id: account.id,
        email: account.email,
        mobileNumber: account.mobileNumber,
        status: account.status,
        isAdmin: Boolean(account.adminRole),
        adminRole: account.adminRole?.roleName || null,
        hasProfile: Boolean(account.memberProfile),
        memberProfile: account.memberProfile
          ? {
              id: account.memberProfile.id,
              classification: account.memberProfile.classification,
              fullName: `${account.memberProfile.person.firstName} ${account.memberProfile.person.lastName}`.trim(),
              rank: account.memberProfile.person.rank,
              isMemberActive: account.memberProfile.membership?.status === "ACTIVE",
            }
          : null,
        applicationStatus: latestApplication ? latestApplication.status : "NONE",
        applicationId: latestApplication ? latestApplication.id : null,
      },
    };
  }

  /**
   * Complete login or registration with mobile OTP
   * Enforces single active session per account
   */
  static async verifyPhoneOtp(
    phone: string,
    code: string,
    deviceId: string,
    deviceName: string,
    ipAddress?: string
  ) {
    const cleanPhone = phone.trim();
    const verification = OtpService.verifyOtp(cleanPhone, code);

    if (!verification.valid) {
      throw new Error(verification.reason || "Invalid verification code");
    }

    let account = await prisma.account.findUnique({
      where: { mobileNumber: cleanPhone },
      include: {
        adminRole: true,
        memberProfile: {
          include: {
            person: true,
            membership: true,
          },
        },
        applications: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!account) {
      account = await prisma.account.create({
        data: {
          mobileNumber: cleanPhone,
          status: "PENDING",
        },
        include: {
          adminRole: true,
          memberProfile: {
            include: {
              person: true,
              membership: true,
            },
          },
          applications: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      });
    }

    if (account.status === "SUSPENDED") {
      throw new Error("Your account access has been suspended by an administrator");
    }

    // Invalidate previous active sessions
    await prisma.accountSession.updateMany({
      where: {
        accountId: account.id,
        isActive: true,
      },
      data: {
        isActive: false,
      },
    });

    const tokenJti = crypto.randomUUID();

    const token = jwt.sign(
      {
        accountId: account.id,
        jti: tokenJti,
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as any }
    );

    await prisma.accountSession.create({
      data: {
        accountId: account.id,
        tokenJti,
        deviceId,
        deviceName,
        ipAddress,
        isActive: true,
      },
    });

    const latestApplication = account.applications[0] || null;

    return {
      token,
      account: {
        id: account.id,
        email: account.email,
        mobileNumber: account.mobileNumber,
        status: account.status,
        isAdmin: Boolean(account.adminRole),
        adminRole: account.adminRole?.roleName || null,
        hasProfile: Boolean(account.memberProfile),
        memberProfile: account.memberProfile
          ? {
              id: account.memberProfile.id,
              classification: account.memberProfile.classification,
              fullName: `${account.memberProfile.person.firstName} ${account.memberProfile.person.lastName}`.trim(),
              rank: account.memberProfile.person.rank,
              isMemberActive: account.memberProfile.membership?.status === "ACTIVE",
            }
          : null,
        applicationStatus: latestApplication ? latestApplication.status : "NONE",
        applicationId: latestApplication ? latestApplication.id : null,
      },
    };
  }

  /**
   * Log out and deactivate current device session
   */
  static async logout(sessionJti: string) {
    await prisma.accountSession.updateMany({
      where: { tokenJti: sessionJti },
      data: { isActive: false },
    });
    return { success: true, message: "Logged out successfully" };
  }

  /**
   * Fetch current authenticated user info
   */
  static async getCurrentUser(accountId: string) {
    const account = await prisma.account.findUnique({
      where: { id: accountId },
      include: {
        adminRole: true,
        memberProfile: {
          include: {
            person: true,
            membership: {
              include: {
                membershipCard: true,
              },
            },
          },
        },
        applications: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!account) {
      throw new Error("Account not found");
    }

    const latestApplication = account.applications[0] || null;

    return {
      id: account.id,
      email: account.email,
      mobileNumber: account.mobileNumber,
      status: account.status,
      isAdmin: Boolean(account.adminRole),
      adminRole: account.adminRole?.roleName || null,
      memberProfile: account.memberProfile
        ? {
            id: account.memberProfile.id,
            classification: account.memberProfile.classification,
            fullName: `${account.memberProfile.person.firstName} ${account.memberProfile.person.lastName}`.trim(),
            rank: account.memberProfile.person.rank,
            serviceNumber: account.memberProfile.person.serviceNumber,
            courseYear: account.memberProfile.person.courseYear,
            membershipStatus: account.memberProfile.membership?.status || null,
            membershipNumber: account.memberProfile.membership?.membershipNumber || null,
            cardStatus: account.memberProfile.membership?.membershipCard?.status || null,
            cardNumber: account.memberProfile.membership?.membershipCard?.cardNumber || null,
            qrCode: account.memberProfile.membership?.membershipCard?.qrVerificationCode || null,
          }
        : null,
      applicationStatus: latestApplication ? latestApplication.status : "NONE",
      applicationId: latestApplication ? latestApplication.id : null,
      rejectionReason: latestApplication ? latestApplication.rejectionReason : null,
    };
  }
}
