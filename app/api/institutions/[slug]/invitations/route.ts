import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash } from "crypto";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
    params: Promise<{ slug: string }>;
}

const invitationSchema = z.object({
    email: z.email().trim().toLowerCase(),
    role: z.enum([
        "REGISTRAR",
        "DEAN",
        "HOD",
        "LECTURER",
        "FINANCE_OFFICER",
        "ADMISSIONS_OFFICER",
        "LIBRARIAN",
        "STAFF",
    ]),
});

export async function GET(
    _request: NextRequest,
    { params }: RouteParams
) {
    const { slug } = await params;
    const session = await getCurrentUser();

    if (!session) {
        return NextResponse.json(
            { message: "Unauthorized." },
            { status: 401 }
        );
    }

    const membership = session.user.memberships.find(
        (item) => item.institution.slug === slug
    );

    if (
        !membership ||
        membership.institution.status !== "ACTIVE" ||
        membership.role !== "INSTITUTION_ADMIN"
    ) {
        return NextResponse.json(
            { message: "Access denied." },
            { status: 403 }
        );
    }

    const invitations = await prisma.institutionInvitation.findMany({
        where: {
            institutionId: membership.institutionId,
        },
        orderBy: { createdAt: "desc" },
        select: {
            id: true,
            email: true,
            role: true,
            expiresAt: true,
            acceptedAt: true,
            revokedAt: true,
            createdAt: true,
        },
    });

    return NextResponse.json({ invitations });
}

export async function POST(
    request: NextRequest,
    { params }: RouteParams
) {
    const { slug } = await params;
    const session = await getCurrentUser();

    if (!session) {
        return NextResponse.json(
            { message: "Unauthorized." },
            { status: 401 }
        );
    }

    const membership = session.user.memberships.find(
        (item) => item.institution.slug === slug
    );

    if (
        !membership ||
        membership.institution.status !== "ACTIVE" ||
        membership.role !== "INSTITUTION_ADMIN"
    ) {
        return NextResponse.json(
            { message: "Access denied." },
            { status: 403 }
        );
    }

    const body = await request.json();
    const validation = invitationSchema.safeParse(body);

    if (!validation.success) {
        return NextResponse.json(
            {
                message: "Invalid invitation details.",
                errors: validation.error.flatten(),
            },
            { status: 400 }
        );
    }

    const email = validation.data.email;

    const existingUser = await prisma.user.findUnique({
        where: { email },
        select: {
            id: true,
            memberships: {
                where: {
                    institutionId: membership.institutionId,
                    status: "ACTIVE",
                },
                select: { id: true },
            },
        },
    });

    if (existingUser?.memberships.length) {
        return NextResponse.json(
            { message: "This person is already an active member of the institution." },
            { status: 409 }
        );
    }

    const existingInvitation =
        await prisma.institutionInvitation.findFirst({
            where: {
                institutionId: membership.institutionId,
                email,
                acceptedAt: null,
                revokedAt: null,
                expiresAt: { gt: new Date() },
            },
        });

    if (existingInvitation) {
        return NextResponse.json(
            { message: "An active invitation already exists for this email address." },
            { status: 409 }
        );
    }

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256")
        .update(rawToken)
        .digest("hex");

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const invitation = await prisma.institutionInvitation.upsert({
        where: {
            institutionId_email: {
                institutionId: membership.institutionId,
                email,
            },
        },
        create: {
            institutionId: membership.institutionId,
            email,
            role: validation.data.role,
            tokenHash,
            invitedByUserId: session.user.id,
            expiresAt,
        },
        update: {
            role: validation.data.role,
            tokenHash,
            invitedByUserId: session.user.id,
            expiresAt,
            acceptedAt: null,
            revokedAt: null,
        },
        select: {
            id: true,
            email: true,
            role: true,
            expiresAt: true,
        },
    });

    const invitationUrl = `${process.env.NEXT_PUBLIC_APP_URL}/accept-invitation?token=${rawToken}`;

    return NextResponse.json(
        {
            message: "Invitation created successfully.",
            invitation,
            invitationUrl,
        },
        { status: 201 }
    );
}