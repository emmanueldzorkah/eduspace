
import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { z } from "zod";

import { prisma } from "@/lib/prisma";

const verificationSchema = z.object({
    token: z.string().regex(/^[a-f0-9]{64}$/i, "Invalid verification token."),
});

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const result = verificationSchema.safeParse(body);

        if (!result.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Invalid verification link.",
                },
                { status: 400 }
            );
        }

        // Hash the token before looking it up.
        const tokenHash = createHash("sha256")
            .update(result.data.token)
            .digest("hex");

        const verificationRecord =
            await prisma.emailVerificationToken.findUnique({
                where: { tokenHash },
                select: {
                    id: true,
                    userId: true,
                    expiresAt: true,
                    usedAt: true,
                },
            });

        if (!verificationRecord) {
            return NextResponse.json(
                {
                    success: false,
                    message: "This verification link is invalid.",
                },
                { status: 400 }
            );
        }

        if (verificationRecord.usedAt) {
            return NextResponse.json(
                {
                    success: false,
                    message: "This verification link has already been used.",
                },
                { status: 400 }
            );
        }

        const now = new Date();

        if (verificationRecord.expiresAt <= now) {
            return NextResponse.json(
                {
                    success: false,
                    message: "This verification link has expired.",
                },
                { status: 400 }
            );
        }

        // Atomically mark the token as used and verify the user.
        const verified = await prisma.$transaction(async (tx) => {
            const tokenUpdate =
                await tx.emailVerificationToken.updateMany({
                    where: {
                        id: verificationRecord.id,
                        usedAt: null,
                        expiresAt: { gt: now },
                    },
                    data: {
                        usedAt: now,
                    },
                });

            if (tokenUpdate.count !== 1) {
                return false;
            }

            await tx.user.update({
                where: { id: verificationRecord.userId },
                data: {
                    emailVerified: now,
                },
            });

            return true;
        });

        if (!verified) {
            return NextResponse.json(
                {
                    success: false,
                    message:
                        "This verification link is expired or has already been used.",
                },
                { status: 400 }
            );
        }

        return NextResponse.json({
            success: true,
            message:
                "Your email address has been verified successfully. Your institution registration is awaiting approval.",
        });
    } catch (error) {
        console.error("Email verification error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Unable to verify your email. Please try again.",
            },
            { status: 500 }
        );
    }
}
