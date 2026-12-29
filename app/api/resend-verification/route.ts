import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/lib/email";
import { z } from "zod";

import {
    resendIpLimiter,
    resendEmailLimiter,
    hashRateLimitKey,
} from "@/lib/rate-limit";

const resendSchema = z.object({
    email: z.email(),
});

const genericResponse = {
    success: true,
    message:
        "If an unverified account exists with that email address, a verification link will be sent.",
};

export async function POST(request: Request) {
    try {
        // Identify the requesting IP address.
        const forwardedFor = request.headers.get("x-forwarded-for");
        const ip = forwardedFor?.split(",")[0]?.trim() || "unknown";

        // Apply IP rate limit.
        const ipLimit = await resendIpLimiter.limit(
            hashRateLimitKey(ip)
        );

        if (!ipLimit.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Too many requests. Please try again later.",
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
        const result = resendSchema.safeParse(body);

        if (!result.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Please enter a valid email address.",
                },
                { status: 400 }
            );
        }

        const email = result.data.email.trim().toLowerCase();

        // Apply email-specific rate limit.
        const emailLimit = await resendEmailLimiter.limit(
            hashRateLimitKey(email)
        );

        if (!emailLimit.success) {
            return NextResponse.json(genericResponse);
        }

        const user = await prisma.user.findUnique({
            where: { email },
            select: {
                id: true,
                firstName: true,
                emailVerified: true,
            },
        });

        if (!user || user.emailVerified) {
            return NextResponse.json(genericResponse);
        }

        const now = new Date();
        const token = randomBytes(32).toString("hex");
        const tokenHash = createHash("sha256")
            .update(token)
            .digest("hex");

        const expiresAt = new Date(
            now.getTime() + 24 * 60 * 60 * 1000
        );

        await prisma.$transaction(async (tx) => {
            await tx.emailVerificationToken.updateMany({
                where: {
                    userId: user.id,
                    usedAt: null,
                },
                data: { usedAt: now },
            });

            await tx.emailVerificationToken.create({
                data: {
                    userId: user.id,
                    tokenHash,
                    expiresAt,
                },
            });
        });

        await sendVerificationEmail(
            email,
            user.firstName,
            token
        );

        return NextResponse.json(genericResponse);
    } catch (error) {
        console.error("Resend verification error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Unable to process your request at this time.",
            },
            { status: 500 }
        );
    }
}