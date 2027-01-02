import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
    params: Promise<{
        slug: string;
        applicationId: string;
    }>;
}

async function authorizeAccess(slug: string) {
    const session = await getCurrentUser();

    if (!session) {
        return {
            error: NextResponse.json(
                { message: "Unauthorized." },
                { status: 401 }
            ),
        };
    }

    const membership = session.user.memberships.find(
        (item) => item.institution.slug === slug
    );

    if (!membership || membership.institution.status !== "ACTIVE") {
        return {
            error: NextResponse.json(
                { message: "Access denied." },
                { status: 403 }
            ),
        };
    }

    const allowedRoles = [
        "INSTITUTION_ADMIN",
        "REGISTRAR",
        "ADMISSIONS_OFFICER",
    ];

    if (!allowedRoles.includes(membership.role)) {
        return {
            error: NextResponse.json(
                { message: "Access denied." },
                { status: 403 }
            ),
        };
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

    const assignments =
        await prisma.admissionApplicationAssignment.findMany({
            where: {
                institutionId: access.institutionId,
                applicationId,
            },
            orderBy: { assignedAt: "desc" },
            include: {
                assignedTo: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                    },
                },
                assignedBy: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        });

    return NextResponse.json({ assignments });
}

export async function POST(
    request: NextRequest,
    { params }: RouteParams
) {
    const { slug, applicationId } = await params;
    const access = await authorizeAccess(slug);

    if ("error" in access) return access.error;

    const body = await request.json();

    if (
        typeof body.userId !== "string" ||
        !body.userId.trim()
    ) {
        return NextResponse.json(
            { message: "Please select an admissions officer." },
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

    const officer = await prisma.membership.findFirst({
        where: {
            institutionId: access.institutionId,
            userId: body.userId,
            status: "ACTIVE",
            role: {
                in: [
                    "INSTITUTION_ADMIN",
                    "REGISTRAR",
                    "ADMISSIONS_OFFICER",
                ],
            },
            institution: {
                status: "ACTIVE",
            },
            user: {
                status: "ACTIVE",
                emailVerified: {
                    not: null,
                },
            },
        },
        select: { userId: true },
    });

    if (!officer) {
        return NextResponse.json(
            { message: "The selected staff member is not an eligible admissions officer." },
            { status: 400 }
        );
    }

    const activeAssignment =
        await prisma.admissionApplicationAssignment.findFirst({
            where: {
                institutionId: access.institutionId,
                applicationId,
                unassignedAt: null,
            },
        });

    if (activeAssignment?.assignedToUserId === body.userId) {
        return NextResponse.json(
            { message: "This application is already assigned to that staff member." },
            { status: 409 }
        );
    }

    const now = new Date();

    const assignment = await prisma.$transaction(async (tx) => {
        if (activeAssignment) {
            await tx.admissionApplicationAssignment.update({
                where: { id: activeAssignment.id },
                data: { unassignedAt: now },
            });
        }

        return tx.admissionApplicationAssignment.create({
            data: {
                institutionId: access.institutionId,
                applicationId,
                assignedToUserId: body.userId,
                assignedByUserId: access.userId,
            },
            include: {
                assignedTo: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                    },
                },
                assignedBy: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        });
    });

    return NextResponse.json(
        {
            message: "Application assigned successfully.",
            assignment,
        },
        { status: 201 }
    );
}