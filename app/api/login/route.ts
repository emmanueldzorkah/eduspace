import { NextResponse } from "next/server";
import { compare } from "bcryptjs";
import { randomBytes, createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import {
    loginIpLimiter,
    loginEmailLimiter,
    hashRateLimitKey,
} from "@/lib/rate-limit";
import { z } from "zod";

const loginSchema = z.object({
    email: z.email(),
    password: z.string().min(1),
});

const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

export async function POST(request: Request) {
    try {
        // Apply IP-based rate limiting.
        const forwardedFor = request.headers.get("x-forwarded-for");
        const ip = forwardedFor?.split(",")[0]?.trim() || "unknown";

        const ipLimit = await loginIpLimiter.limit(
            hashRateLimitKey(ip)
        );

        if (!ipLimit.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Too many login attempts. Please try again later.",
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

        // Validate request body.
        const body = await request.json();
        const result = loginSchema.safeParse(body);

        if (!result.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Please provide a valid email and password.",
                },
                { status: 400 }
            );
        }

        const email = result.data.email.trim().toLowerCase();
        const password = result.data.password;

        // Apply email-based rate limiting.
        const emailLimit = await loginEmailLimiter.limit(
            hashRateLimitKey(email)
        );

        if (!emailLimit.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Too many login attempts. Please try again later.",
                },
                { status: 429 }
            );
        }

        // Find the user.
        const user = await prisma.user.findUnique({
            where: { email },
            select: {
                id: true,
                passwordHash: true,
                status: true,
                emailVerified: true,
                memberships: {
                    where: { status: "ACTIVE" },
                    select: { id: true },
                },
            },
        });

        // Check credentials.
        if (!user) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Invalid email or password.",
                },
                { status: 401 }
            );
        }

        const passwordMatches = await compare(
            password,
            user.passwordHash
        );

        if (!passwordMatches) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Invalid email or password.",
                },
                { status: 401 }
            );
        }

        if (user.status !== "ACTIVE") {
            return NextResponse.json(
                {
                    success: false,
                    message: "Your account is not currently active.",
                },
                { status: 403 }
            );
        }

        if (!user.emailVerified) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Please verify your email address before logging in.",
                },
                { status: 403 }
            );
        }

        if (user.memberships.length === 0) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Your account has no active institution membership.",
                },
                { status: 403 }
            );
        }

        // Generate a secure session token.
        const sessionToken = randomBytes(32).toString("hex");

        const tokenHash = createHash("sha256")
            .update(sessionToken)
            .digest("hex");

        const expiresAt = new Date(
            Date.now() + SESSION_DURATION
        );

        // Save the hashed token in the database.
        await prisma.session.create({
            data: {
                userId: user.id,
                tokenHash,
                expiresAt,
            },
        });

        // Update last login.
        await prisma.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
        });

        const response = NextResponse.json({
            success: true,
            message: "Login successful.",
        });

        // Store the raw token in a secure HTTP-only cookie.
        response.cookies.set("eduspace_session", sessionToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            expires: expiresAt,
        });

        return response;
    } catch (error) {
        console.error("Login error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Unable to process your login request.",
            },
            { status: 500 }
        );
    }
}