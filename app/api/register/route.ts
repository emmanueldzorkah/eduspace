
import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import { sendVerificationEmail } from "@/lib/email";

import { prisma } from "@/lib/prisma";
import { registrationSchema } from "@/lib/validations/registration";

import { registrationIpLimiter, hashRateLimitKey} from "@/lib/rate-limit";

export async function POST(request: Request) {
    try {
        // Identify the requesting IP address.
        const forwardedFor = request.headers.get("x-forwarded-for");
        const ip = forwardedFor?.split(",")[0]?.trim() || "unknown";

        // Apply registration rate limit.
        const ipLimit = await registrationIpLimiter.limit(
            hashRateLimitKey(ip)
        );

        if (!ipLimit.success) {
            return NextResponse.json(
                {
                    success: false,
                    message:
                        "Too many registration attempts. Please try again later.",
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

        // Validate submitted information
        const result = registrationSchema.safeParse(body);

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
        const email = data.adminEmail.trim().toLowerCase();

        // Check whether the administrator email already exists
        const existingUser = await prisma.user.findUnique({
            where: { email },
            select: { id: true },
        });

        if (existingUser) {
            return NextResponse.json(
                {
                    success: false,
                    message: "An account with this email address already exists.",
                },
                { status: 409 }
            );
        }

        // Generate a unique institution code and slug
        const suffix = randomBytes(4).toString("hex");
        const baseSlug =
            data.institutionName
                .toLowerCase()
                .normalize("NFKD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "")
                .slice(0, 80) || "institution";

        const codeBase =
            data.institutionName
                .toUpperCase()
                .replace(/[^A-Z0-9]+/g, "")
                .slice(0, 12) || "INST";

        const slug = `${baseSlug}-${suffix}`;
        const code = `${codeBase}-${suffix.toUpperCase()}`;

        // Hash the administrator's password
        const passwordHash = await hash(data.password, 12);

        // Generate an email verification token
        const verificationToken = randomBytes(32).toString("hex");

        const tokenHash = createHash("sha256")
            .update(verificationToken)
            .digest("hex");

        const expiresAt = new Date(
            Date.now() + 24 * 60 * 60 * 1000
        );

        // Create all registration records in one transaction
        const registration = await prisma.$transaction(
            async (tx) => {
                const institution = await tx.institution.create({
                    data: {
                        name: data.institutionName,
                        code,
                        slug,
                        type: data.institutionType,
                        email: data.institutionEmail || null,
                        phone: data.institutionPhone || null,
                        country: data.country,
                        status: "PENDING",
                    },
                });

                const user = await tx.user.create({
                    data: {
                        firstName: data.firstName,
                        lastName: data.lastName,
                        otherNames: data.otherNames || null,
                        email,
                        phone: data.adminPhone || null,
                        passwordHash,
                    },
                });

                await tx.membership.create({
                    data: {
                        institutionId: institution.id,
                        userId: user.id,
                        role: "INSTITUTION_ADMIN",
                        status: "ACTIVE",
                    },
                });

                await tx.emailVerificationToken.create({
                    data: {
                        userId: user.id,
                        tokenHash,
                        expiresAt,
                    },
                });

                return {
                    institutionId: institution.id,
                    institutionName: institution.name,
                    administratorEmail: user.email,
                };
            }
        );

        let emailSent = false;

        try {
            await sendVerificationEmail(
                email,
                data.firstName,
                verificationToken
            );

            emailSent = true;
        } catch (emailError) {
            console.error(
                "Verification email delivery failed:",
                emailError
            );
        }

        // Do not return the raw verification token.
        // Email delivery will be connected in the next stage.
        return NextResponse.json(
            {
                success: true,
                message: emailSent
                    ? "Registration successful. Please check your email to verify your account."
                    : "Registration was created, but the verification email could not be sent. Please request another verification email.",
                data: registration,
                emailSent,
            },
            { status: 201 }
          );
    } catch (error) {
        console.error("EduSpace registration error:", error);

        return NextResponse.json(
            {
                success: false,
                message:
                    "Registration could not be completed. Please try again.",
            },
            { status: 500 }
        );
    }
}
