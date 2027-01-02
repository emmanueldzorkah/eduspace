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

const noteSchema = z.object({
    note: z.string().trim().min(1).max(5000),
});

async function authorizeAccess(slug: string) {
    const session = await getCurrentUser();

    if (!session) {
        return { error: "Unauthorized.", status: 401 as const };
    }

    const membership = session.user.memberships.find(
        (item) => item.institution.slug === slug
    );

    if (!membership || membership.institution.status !== "ACTIVE") {
        return { error: "Institution access denied.", status: 403 as const };
    }

    const allowedRoles = [
        "INSTITUTION_ADMIN",
        "REGISTRAR",
        "ADMISSIONS_OFFICER",
    ];

    if (!allowedRoles.includes(membership.role)) {
        return {
            error: "You do not have permission to access review notes.",
            status: 403 as const,
        };
    }

    return { session, membership };
}

export async function GET(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        const { slug, applicationId } = await params;
        const access = await authorizeAccess(slug);

        if ("error" in access) {
            return NextResponse.json(
                { message: access.error },
                { status: access.status }
            );
        }

        const application = await prisma.admissionApplication.findFirst({
            where: {
                id: applicationId,
                institutionId: access.membership.institutionId,
            },
            select: { id: true },
        });

        if (!application) {
            return NextResponse.json(
                { message: "Application not found." },
                { status: 404 }
            );
        }

        const notes =
            await prisma.admissionApplicationReviewNote.findMany({
                where: {
                    institutionId: access.membership.institutionId,
                    applicationId: application.id,
                },
                include: {
                    createdBy: {
                        select: {
                            firstName: true,
                            lastName: true,
                        },
                    },
                },
                orderBy: {
                    createdAt: "desc",
                },
            });

        return NextResponse.json({ notes });
    } catch (error) {
        console.error("Fetch review notes error:", error);

        return NextResponse.json(
            { message: "Failed to retrieve review notes." },
            { status: 500 }
        );
    }
}

export async function POST(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        const { slug, applicationId } = await params;
        const access = await authorizeAccess(slug);

        if ("error" in access) {
            return NextResponse.json(
                { message: access.error },
                { status: access.status }
            );
        }

        const body = await request.json();
        const validation = noteSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    message: "Please enter a valid note.",
                    errors: validation.error.flatten(),
                },
                { status: 400 }
            );
        }

        const application = await prisma.admissionApplication.findFirst({
            where: {
                id: applicationId,
                institutionId: access.membership.institutionId,
            },
            select: { id: true },
        });

        if (!application) {
            return NextResponse.json(
                { message: "Application not found." },
                { status: 404 }
            );
        }

        const note = await prisma.admissionApplicationReviewNote.create({
            data: {
                institutionId: access.membership.institutionId,
                applicationId: application.id,
                createdByUserId: access.session.user.id,
                note: validation.data.note,
            },
            include: {
                createdBy: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        });

        return NextResponse.json(
            {
                message: "Review note added successfully.",
                note,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Create review note error:", error);

        return NextResponse.json(
            { message: "Failed to add review note." },
            { status: 500 }
        );
    }
}