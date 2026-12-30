import { cookies } from "next/headers";
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE = "eduspace_session";

export async function getCurrentUser() {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get(SESSION_COOKIE)?.value;

    if (!sessionToken) {
        return null;
    }

    const tokenHash = createHash("sha256")
        .update(sessionToken)
        .digest("hex");

    const session = await prisma.session.findUnique({
        where: { tokenHash },
        select: {
            id: true,
            userId: true,
            expiresAt: true,
            revokedAt: true,
            user: {
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    otherNames: true,
                    email: true,
                    status: true,
                    emailVerified: true,
                    memberships: {
                        where: { status: "ACTIVE" },
                        select: {
                            id: true,
                            institutionId: true,
                            role: true,
                            status: true,
                            institution: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    status: true,
                                },
                            },
                        },
                    },
                },
            },
        },
    });

    if (!session) {
        return null;
    }

    if (
        session.revokedAt ||
        session.expiresAt <= new Date() ||
        session.user.status !== "ACTIVE" ||
        !session.user.emailVerified
    ) {
        return null;
    }

    return {
        sessionId: session.id,
        user: session.user,
    };
}