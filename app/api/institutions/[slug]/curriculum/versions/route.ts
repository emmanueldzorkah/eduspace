
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
    params: Promise<{ slug: string }>;
}

async function getInstitutionAccess(slug: string) {
    const session = await getCurrentUser();

    if (!session) {
        return { error: "Unauthorized", status: 401 as const };
    }

    const membership = session.user.memberships.find(
        (item) => item.institution.slug === slug
    );

    if (!membership) {
        return { error: "Institution access denied", status: 403 as const };
    }

    if (membership.institution.status !== "ACTIVE") {
        return { error: "Institution is not active", status: 403 as const };
    }

    return {
        membership,
        institutionId: membership.institutionId,
        userId: session.user.id,
    };
}

const createVersionSchema = z.object({
    programmeId: z.string().min(1),
    title: z.string().trim().min(2).max(200),
    notes: z.string().trim().max(2000).optional(),
});

// GET: Retrieve curriculum version history
export async function GET(
    request: NextRequest,
    { params }: RouteParams
) {
    const { slug } = await params;
    const access = await getInstitutionAccess(slug);

    if ("error" in access) {
        return NextResponse.json(
            { error: access.error },
            { status: access.status }
        );
    }

    const programmeId = request.nextUrl.searchParams.get("programmeId");

    if (!programmeId) {
        return NextResponse.json(
            { error: "Programme ID is required." },
            { status: 400 }
        );
    }

    const programme = await prisma.programme.findFirst({
        where: {
            id: programmeId,
            institutionId: access.institutionId,
        },
        select: { id: true },
    });

    if (!programme) {
        return NextResponse.json(
            { error: "Programme not found." },
            { status: 404 }
        );
    }

    const versions = await prisma.curriculumVersion.findMany({
        where: {
            institutionId: access.institutionId,
            programmeId,
        },
        include: {
            _count: {
                select: { courses: true },
            },
        },
        orderBy: {
            versionNumber: "desc",
        },
    });

    return NextResponse.json({ versions });
}

// POST: Create a curriculum version snapshot
export async function POST(
    request: NextRequest,
    { params }: RouteParams
) {
    const { slug } = await params;
    const access = await getInstitutionAccess(slug);

    if ("error" in access) {
        return NextResponse.json(
            { error: access.error },
            { status: access.status }
        );
    }

    if (access.membership.role !== "INSTITUTION_ADMIN") {
        return NextResponse.json(
            { error: "You do not have permission to create curriculum versions." },
            { status: 403 }
        );
    }

    const body = await request.json();
    const validation = createVersionSchema.safeParse(body);

    if (!validation.success) {
        return NextResponse.json(
            {
                error: "Invalid version information.",
                details: validation.error.flatten(),
            },
            { status: 400 }
        );
    }

    const { programmeId, title, notes } = validation.data;

    const programme = await prisma.programme.findFirst({
        where: {
            id: programmeId,
            institutionId: access.institutionId,
        },
        select: { id: true },
    });

    if (!programme) {
        return NextResponse.json(
            { error: "Programme not found." },
            { status: 404 }
        );
    }

    try {
        const version = await prisma.$transaction(async (tx) => {
            const curriculum = await tx.programmeCourse.findMany({
                where: {
                    institutionId: access.institutionId,
                    programmeId,
                },
                include: {
                    course: {
                        select: {
                            id: true,
                            code: true,
                            title: true,
                            description: true,
                            creditHours: true,
                        },
                    },
                },
                orderBy: [
                    { level: "asc" },
                    { periodSequence: "asc" },
                ],
            });

            if (curriculum.length === 0) {
                throw new Error("EMPTY_CURRICULUM");
            }

            const latestVersion = await tx.curriculumVersion.findFirst({
                where: {
                    institutionId: access.institutionId,
                    programmeId,
                },
                orderBy: {
                    versionNumber: "desc",
                },
                select: {
                    versionNumber: true,
                },
            });

            const versionNumber =
                (latestVersion?.versionNumber ?? 0) + 1;

            const newVersion = await tx.curriculumVersion.create({
                data: {
                    institutionId: access.institutionId,
                    programmeId,
                    versionNumber,
                    title,
                    notes: notes || null,
                    createdByUserId: access.userId,
                },
            });

            await tx.curriculumVersionCourse.createMany({
                data: curriculum.map((item) => ({
                    institutionId: access.institutionId,
                    curriculumVersionId: newVersion.id,
                    sourceCourseId: item.course.id,
                    courseCode: item.course.code,
                    courseTitle: item.course.title,
                    description: item.course.description,
                    creditHours: item.course.creditHours,
                    level: item.level,
                    periodSequence: item.periodSequence,
                    category: item.category,
                    isCompulsory: item.isCompulsory,
                })),
            });

            return newVersion;
        });

        return NextResponse.json(
            {
                message: `Curriculum Version ${version.versionNumber} created successfully.`,
                version,
            },
            { status: 201 }
        );
    } catch (error) {
        if (
            error instanceof Error &&
            error.message === "EMPTY_CURRICULUM"
        ) {
            return NextResponse.json(
                { error: "Assign courses to the programme before creating a version." },
                { status: 400 }
            );
        }

        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2002"
        ) {
            return NextResponse.json(
                { error: "A curriculum version was created simultaneously. Please try again." },
                { status: 409 }
            );
        }

        console.error("Curriculum version creation error:", error);

        return NextResponse.json(
            { error: "Unable to create curriculum version." },
            { status: 500 }
        );
    }
}
