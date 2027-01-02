import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
    const session = await getCurrentUser();

    if (!session) {
        return NextResponse.json(
            { message: "Please log in before accepting an invitation." },
            { status: 401 }
        );
    }

    const body = await request.json();

    if (
        typeof body.token !== "string" ||
        !body.token.trim()
    ) {
        return NextResponse.json(
            { message: "A valid invitation token is required." },
            { status: 400 }
        );
    }

    const tokenHash = createHash("sha256")
        .update(body.token)
        .digest("hex");

    const invitation = await prisma.institutionInvitation.findUnique({
        where: { tokenHash },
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
            { message: "Invitation not found or invalid." },
            { status: 404 }
        );
    }

    if (
        invitation.acceptedAt ||
        invitation.revokedAt ||
        invitation.expiresAt <= new Date()
    ) {
        return NextResponse.json(
            { message: "This invitation has expired, been revoked, or already accepted." },
            { status: 400 }
        );
    }

    if (invitation.institution.status !== "ACTIVE") {
        return NextResponse.json(
            { message: "This institution is not currently active." },
            { status: 400 }
        );
    }

    if (
        session.user.email.toLowerCase() !==
        invitation.email.toLowerCase()
    ) {
        return NextResponse.json(
            { message: "You must log in using the email address that received this invitation." },
            { status: 403 }
        );
    }

    const existingMembership = await prisma.membership.findFirst({
        where: {
            institutionId: invitation.institutionId,
            userId: session.user.id,
        },
    });

    if (existingMembership) {
        if (existingMembership.status === "ACTIVE") {
            return NextResponse.json(
                { message: "You are already an active member of this institution." },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { message: "An existing membership requires administrator review." },
            { status: 409 }
        );
    }

    await prisma.$transaction(async (tx) => {
        await tx.membership.create({
            data: {
                institutionId: invitation.institutionId,
                userId: session.user.id,
                role: invitation.role,
                status: "ACTIVE",
            },
        });

        await tx.institutionInvitation.update({
            where: { id: invitation.id },
            data: { acceptedAt: new Date() },
        });
    });

    return NextResponse.json({
        message: "Invitation accepted successfully.",
        institution: invitation.institution,
        role: invitation.role,
    });
}