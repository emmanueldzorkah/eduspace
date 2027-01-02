
import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { createHash, randomBytes } from "crypto";

import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/lib/email";
import { invitationRegistrationSchema } from "@/lib/validations/invitation-registration";
import {
    registrationIpLimiter,
    hashRateLimitKey,
} from "@/lib/rate-limit";

export async function POST(request: Request) {
    try {
        // Rate-limit registration attempts.
        const forwardedFor = request.headers.get("x-forwarded-for");
        const ip = forwardedFor?.split(",")[0]?.trim() || "unknown";

        const ipLimit = await registrationIpLimiter.limit(
            hashRateLimitKey(ip)
        );

        if (!ipLimit.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Too many registration attempts. Please try again later.",
                },
                {
                    status: 429,
                    headers: {
                        "Retry-After": String(
                            Math.ceil((ipLimit.reset - Date.now()) / 1000)
                        ),
                    },
                }
            );
        }

        const body = await request.json();
        const result = invitationRegistrationSchema.safeParse(body);

        if (!result.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Please correct the registration information.",
                    errors: result.error.flatten(),
                },
                { status: 400 }
            );
        }

        const data = result.data;
        const now = new Date();

        const invitationTokenHash = createHash("sha256")
            .update(data.token)
            .digest("hex");

        const invitation = await prisma.institutionInvitation.findUnique({
            where: { tokenHash: invitationTokenHash },
            include: {
                institution: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        status: true,
                    },
                },
            },
        });

        if (!invitation) {
            return NextResponse.json(
                {
                    success: false,
                    message: "This invitation is invalid.",
                },
                { status: 404 }
            );
        }

        if (
            invitation.acceptedAt ||
            invitation.revokedAt ||
            invitation.expiresAt <= now
        ) {
            return NextResponse.json(
                {
                    success: false,
                    message: "This invitation has expired, been revoked, or already been accepted.",
                },
                { status: 400 }
            );
        }

        if (invitation.institution.status !== "ACTIVE") {
            return NextResponse.json(
                {
                    success: false,
                    message: "This institution is not currently active.",
                },
                { status: 400 }
            );
        }

        const email = invitation.email.trim().toLowerCase();

        const existingUser = await prisma.user.findUnique({
            where: { email },
            select: { id: true },
        });

        if (existingUser) {
            return NextResponse.json(
                {
                    success: false,
                    message: "An account with this invited email already exists. Please sign in instead.",
                },
                { status: 409 }
            );
        }

        const passwordHash = await hash(data.password, 12);

        const verificationToken = randomBytes(32).toString("hex");

        const verificationTokenHash = createHash("sha256")
            .update(verificationToken)
            .digest("hex");

        const verificationExpiresAt = new Date(
            Date.now() + 24 * 60 * 60 * 1000
        );

        const registration = await prisma.$transaction(async (tx) => {
            // Claim the invitation atomically so it cannot be reused.
            const claimedInvitation =
                await tx.institutionInvitation.updateMany({
                    where: {
                        id: invitation.id,
                        acceptedAt: null,
                        revokedAt: null,
                        expiresAt: { gt: now },
                    },
                    data: {
                        acceptedAt: now,
                    },
                });

            if (claimedInvitation.count !== 1) {
                throw new Error("INVITATION_ALREADY_USED");
            }

            const user = await tx.user.create({
                data: {
                    firstName: data.firstName,
                    lastName: data.lastName,
                    otherNames: data.otherNames || null,
                    email,
                    passwordHash,
                },
            });

            await tx.membership.create({
                data: {
                    institutionId: invitation.institutionId,
                    userId: user.id,
                    role: invitation.role,
                    status: "ACTIVE",
                },
            });

            await tx.emailVerificationToken.create({
                data: {
                    userId: user.id,
                    tokenHash: verificationTokenHash,
                    expiresAt: verificationExpiresAt,
                },
            });

            return {
                userId: user.id,
                firstName: user.firstName,
                email: user.email,
                institutionName: invitation.institution.name,
                institutionSlug: invitation.institution.slug,
                role: invitation.role,
            };
        });

        let emailSent = false;

        try {
            await sendVerificationEmail(
                registration.email,
                registration.firstName,
                verificationToken
            );

            emailSent = true;
        } catch (emailError) {
            console.error(
                "Invitation registration verification email failed:",
                emailError
            );
        }

        return NextResponse.json(
            {
                success: true,
                message: emailSent
                    ? "Your account has been created. Please check your email to verify your account before signing in."
                    : "Your account has been created, but the verification email could not be sent. Please request another verification email.",
                emailSent,
                institution: {
                    name: registration.institutionName,
                    slug: registration.institutionSlug,
                },
                role: registration.role,
            },
            { status: 201 }
        );
    } catch (error) {
        if (
            error instanceof Error &&
            error.message === "INVITATION_ALREADY_USED"
        ) {
            return NextResponse.json(
                {
                    success: false,
                    message: "This invitation has already been used or is no longer valid.",
                },
                { status: 409 }
            );
        }

        console.error("Invitation registration error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Account registration could not be completed. Please try again.",
            },
            { status: 500 }
        );
    }
}
