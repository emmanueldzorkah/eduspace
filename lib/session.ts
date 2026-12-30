import { cookies } from "next/headers";
import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE_NAME = "eduspace_session";
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days

function hashToken(token: string) {
    return createHash("sha256").update(token).digest("hex");
}

// Create a new user session.
export async function createSession(userId: string) {
    const token = randomBytes(32).toString("hex");
    const tokenHash = hashToken(token);

    const expiresAt = new Date(Date.now() + SESSION_DURATION);

    await prisma.session.create({
        data: {
            userId,
            tokenHash,
            expiresAt,
        },
    });

    const cookieStore = await cookies();

    cookieStore.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        expires: expiresAt,
    });
}

// Retrieve and validate the current user session.
export async function getCurrentSession() {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (!token) {
        return null;
    }

    const session = await prisma.session.findUnique({
        where: {
            tokenHash: hashToken(token),
        },
        include: {
            user: {
                include: {
                    memberships: {
                        where: {
                            status: "ACTIVE",
                        },
                        include: {
                            institution: true,
                        },
                    },
                },
            },
        },
    });

    if (
        !session ||
        session.revokedAt ||
        session.expiresAt <= new Date() ||
        session.user.status !== "ACTIVE"
    ) {
        cookieStore.delete(SESSION_COOKIE_NAME);
        return null;
    }

    return session;
}

// Revoke the current session and clear its cookie.
export async function deleteSession() {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (token) {
        await prisma.session.updateMany({
            where: {
                tokenHash: hashToken(token),
                revokedAt: null,
            },
            data: {
                revokedAt: new Date(),
            },
        });
    }

    cookieStore.delete(SESSION_COOKIE_NAME);
}