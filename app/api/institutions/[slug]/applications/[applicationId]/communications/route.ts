import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
    params: Promise<{
        slug: string;
        applicationId: string;
    }>;
}

const communicationSchema = z.object({
    type: z.enum(["EMAIL", "PHONE", "SMS", "OTHER"]),
    direction: z.enum(["INBOUND", "OUTBOUND"]),
    subject: z.string().trim().max(200).optional().nullable(),
    message: z.string().trim().min(1).max(10000),
    contactedAt: z.string().datetime().optional(),
});

async function authorizeAccess(slug: string) {
    const session = await getCurrentUser();

    if (!session) {
        return { error: NextResponse.json({ message: "Unauthorized." }, { status: 401 }) };
    }

    const membership = session.user.memberships.find(
        (item) => item.institution.slug === slug
    );

    if (!membership || membership.institution.status !== "ACTIVE") {
        return { error: NextResponse.json({ message: "Access denied." }, { status: 403 }) };
    }

    const allowedRoles = [
        "INSTITUTION_ADMIN",
        "REGISTRAR",
        "ADMISSIONS_OFFICER",
    ];

    if (!allowedRoles.includes(membership.role)) {
        return { error: NextResponse.json({ message: "Access denied." }, { status: 403 }) };
    }

    return {
        institutionId: membership.institutionId,
        userId: session.user.id,
    };
}

export async function GET(
    _request: NextRequest,
    { params }: RouteParams
) {
    const { slug, applicationId } = await params;
    const access = await authorizeAccess(slug);

    if ("error" in access) return access.error;

    const application = await prisma.admissionApplication.findFirst({
        where: {
            id: applicationId,
            institutionId: access.institutionId,
        },
        select: { id: true },
    });

    if (!application) {
        return NextResponse.json(
            { message: "Application not found." },
            { status: 404 }
        );
    }

    const communications =
        await prisma.admissionApplicationCommunication.findMany({
            where: {
                institutionId: access.institutionId,
                applicationId,
            },
            orderBy: { contactedAt: "desc" },
            include: {
                recordedBy: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        });

    return NextResponse.json({ communications });
}

export async function POST(
    request: NextRequest,
    { params }: RouteParams
) {
    const { slug, applicationId } = await params;
    const access = await authorizeAccess(slug);

    if ("error" in access) return access.error;

    const body = await request.json();
    const validation = communicationSchema.safeParse(body);

    if (!validation.success) {
        return NextResponse.json(
            {
                message: "Invalid communication details.",
                errors: validation.error.flatten(),
            },
            { status: 400 }
        );
    }

    const application = await prisma.admissionApplication.findFirst({
        where: {
            id: applicationId,
            institutionId: access.institutionId,
        },
        select: { id: true },
    });

    if (!application) {
        return NextResponse.json(
            { message: "Application not found." },
            { status: 404 }
        );
    }

    const communication =
        await prisma.admissionApplicationCommunication.create({
            data: {
                institutionId: access.institutionId,
                applicationId,
                recordedByUserId: access.userId,
                type: validation.data.type,
                direction: validation.data.direction,
                subject: validation.data.subject || null,
                message: validation.data.message,
                contactedAt: validation.data.contactedAt
                    ? new Date(validation.data.contactedAt)
                    : new Date(),
            },
            include: {
                recordedBy: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        });

    return NextResponse.json(
        {
            message: "Communication recorded successfully.",
            communication,
        },
        { status: 201 }
    );
}