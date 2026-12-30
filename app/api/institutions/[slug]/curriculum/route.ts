
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
    params: Promise<{ slug: string }>;
}

const curriculumSchema = z.object({
    programmeId: z.string().min(1),
    courseId: z.string().min(1),
    level: z.number().int().min(100).max(900),
    periodSequence: z.number().int().min(1).max(3),
    category: z.enum([
        "CORE",
        "ELECTIVE",
        "REQUIRED",
        "OPTIONAL",
    ]).default("CORE"),
    isCompulsory: z.boolean().default(true),
});

const updateCurriculumSchema = curriculumSchema.extend({
    id: z.string().min(1),
});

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
    };
}

function isAdmin(role: string) {
    return role === "INSTITUTION_ADMIN";
}

function handleDuplicateError(error: unknown) {
    if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
    ) {
        return NextResponse.json(
            { error: "This course has already been assigned to the programme." },
            { status: 409 }
        );
    }

    return null;
}

// GET: Retrieve curriculum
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

    const programmeId =
        request.nextUrl.searchParams.get("programmeId");

    if (programmeId) {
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
    }

    const curriculum = await prisma.programmeCourse.findMany({
        where: {
            institutionId: access.institutionId,
            ...(programmeId ? { programmeId } : {}),
        },
        include: {
            programme: {
                select: {
                    id: true,
                    name: true,
                    code: true,
                },
            },
            course: {
                select: {
                    id: true,
                    code: true,
                    title: true,
                    creditHours: true,
                    status: true,
                },
            },
        },
        orderBy: [
            { programmeId: "asc" },
            { level: "asc" },
            { periodSequence: "asc" },
        ],
    });

    return NextResponse.json({ curriculum });
}

// POST: Assign a course to a programme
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

    if (!isAdmin(access.membership.role)) {
        return NextResponse.json(
            { error: "You do not have permission to manage curriculum." },
            { status: 403 }
        );
    }

    const body = await request.json();
    const validation = curriculumSchema.safeParse(body);

    if (!validation.success) {
        return NextResponse.json(
            {
                error: "Invalid curriculum information.",
                details: validation.error.flatten(),
            },
            { status: 400 }
        );
    }

    const data = validation.data;

    const institution = await prisma.institution.findUnique({
        where: { id: access.institutionId },
        select: { calendarType: true },
    });

    const maximumPeriod =
        institution?.calendarType === "TRIMESTER" ? 3 : 2;

    if (data.periodSequence > maximumPeriod) {
        return NextResponse.json(
            {
                error: `This institution uses ${institution?.calendarType === "TRIMESTER" ? "three trimesters" : "two semesters"}.`,
            },
            { status: 400 }
        );
    }

    const [programme, course] = await Promise.all([
        prisma.programme.findFirst({
            where: {
                id: data.programmeId,
                institutionId: access.institutionId,
            },
            select: { id: true },
        }),
        prisma.course.findFirst({
            where: {
                id: data.courseId,
                institutionId: access.institutionId,
            },
            select: {
                id: true,
                status: true,
            },
        }),
    ]);

    if (!programme) {
        return NextResponse.json(
            { error: "Programme not found." },
            { status: 404 }
        );
    }

    if (!course) {
        return NextResponse.json(
            { error: "Course not found." },
            { status: 404 }
        );
    }

    if (course.status !== "ACTIVE") {
        return NextResponse.json(
            { error: "Only active courses can be assigned." },
            { status: 400 }
        );
    }

    try {
        const curriculum = await prisma.programmeCourse.create({
            data: {
                institutionId: access.institutionId,
                ...data,
            },
            include: {
                programme: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                    },
                },
                course: {
                    select: {
                        id: true,
                        code: true,
                        title: true,
                        creditHours: true,
                        status: true,
                    },
                },
            },
        });

        return NextResponse.json(
            {
                message: "Course assigned successfully.",
                curriculum,
            },
            { status: 201 }
        );
    } catch (error) {
        const duplicate = handleDuplicateError(error);

        if (duplicate) return duplicate;

        console.error("Curriculum assignment error:", error);

        return NextResponse.json(
            { error: "Unable to assign course." },
            { status: 500 }
        );
    }
}

// PATCH: Update a curriculum assignment
export async function PATCH(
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

    if (!isAdmin(access.membership.role)) {
        return NextResponse.json(
            { error: "You do not have permission to manage curriculum." },
            { status: 403 }
        );
    }

    const body = await request.json();
    const validation = updateCurriculumSchema.safeParse(body);

    if (!validation.success) {
        return NextResponse.json(
            {
                error: "Invalid curriculum information.",
                details: validation.error.flatten(),
            },
            { status: 400 }
        );
    }

    const { id, ...data } = validation.data;

    const existing = await prisma.programmeCourse.findFirst({
        where: {
            id,
            institutionId: access.institutionId,
        },
    });

    if (!existing) {
        return NextResponse.json(
            { error: "Curriculum assignment not found." },
            { status: 404 }
        );
    }

    const institution = await prisma.institution.findUnique({
        where: { id: access.institutionId },
        select: { calendarType: true },
    });

    const maximumPeriod =
        institution?.calendarType === "TRIMESTER" ? 3 : 2;

    if (data.periodSequence > maximumPeriod) {
        return NextResponse.json(
            { error: "Invalid academic period for this institution." },
            { status: 400 }
        );
    }

    const [programme, course] = await Promise.all([
        prisma.programme.findFirst({
            where: {
                id: data.programmeId,
                institutionId: access.institutionId,
            },
            select: { id: true },
        }),
        prisma.course.findFirst({
            where: {
                id: data.courseId,
                institutionId: access.institutionId,
            },
            select: {
                id: true,
                status: true,
            },
        }),
    ]);

    if (!programme) {
        return NextResponse.json(
            { error: "Programme not found." },
            { status: 404 }
        );
    }

    if (!course) {
        return NextResponse.json(
            { error: "Course not found." },
            { status: 404 }
        );
    }

    if (course.status !== "ACTIVE") {
        return NextResponse.json(
            { error: "Only active courses can be assigned." },
            { status: 400 }
        );
    }

    try {
        const curriculum = await prisma.programmeCourse.update({
            where: { id },
            data,
            include: {
                programme: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                    },
                },
                course: {
                    select: {
                        id: true,
                        code: true,
                        title: true,
                        creditHours: true,
                        status: true,
                    },
                },
            },
        });

        return NextResponse.json({
            message: "Curriculum assignment updated successfully.",
            curriculum,
        });
    } catch (error) {
        const duplicate = handleDuplicateError(error);

        if (duplicate) return duplicate;

        console.error("Curriculum update error:", error);

        return NextResponse.json(
            { error: "Unable to update curriculum assignment." },
            { status: 500 }
        );
    }
}

// DELETE: Remove a course from a programme
export async function DELETE(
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

    if (!isAdmin(access.membership.role)) {
        return NextResponse.json(
            { error: "You do not have permission to manage curriculum." },
            { status: 403 }
        );
    }

    const body = await request.json();

    const validation = z.object({
        id: z.string().min(1),
    }).safeParse(body);

    if (!validation.success) {
        return NextResponse.json(
            { error: "A valid curriculum assignment ID is required." },
            { status: 400 }
        );
    }

    const existing = await prisma.programmeCourse.findFirst({
        where: {
            id: validation.data.id,
            institutionId: access.institutionId,
        },
    });

    if (!existing) {
        return NextResponse.json(
            { error: "Curriculum assignment not found." },
            { status: 404 }
        );
    }

    await prisma.programmeCourse.delete({
        where: { id: existing.id },
    });

    return NextResponse.json({
        message: "Course removed from programme curriculum successfully.",
    });
}

