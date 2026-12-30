
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteContext {
    params: Promise<{ slug: string }>;
}

const programmeSchema = z.object({
    departmentId: z.string().min(1, "Please select a department."),
    name: z.string().trim().min(2).max(200),
    code: z.string()
        .trim()
        .min(2)
        .max(30)
        .regex(/^[a-zA-Z0-9_-]+$/, "Programme code contains invalid characters.")
        .transform((value) => value.toUpperCase()),
    qualification: z.string().trim().min(2).max(150),
    duration: z.string().trim().min(1).max(50),
    studyMode: z.enum([
        "FULL_TIME",
        "PART_TIME",
        "DISTANCE",
        "ONLINE",
        "HYBRID",
    ]),
});

const updateProgrammeSchema = programmeSchema.extend({
    id: z.string().min(1),
});

const deleteProgrammeSchema = z.object({
    id: z.string().min(1),
});

// GET: List institution programmes
export async function GET(
    _request: NextRequest,
    { params }: RouteContext
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json(
                { error: "Unauthorized." },
                { status: 401 }
            );
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership) {
            return NextResponse.json(
                { error: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "This institution is not active." },
                { status: 403 }
            );
        }

        const programmes = await prisma.programme.findMany({
            where: {
                institutionId: membership.institutionId,
            },
            include: {
                department: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        faculty: {
                            select: {
                                id: true,
                                name: true,
                                code: true,
                            },
                        },
                    },
                },
            },
            orderBy: {
                name: "asc",
            },
        });

        return NextResponse.json({ programmes });
    } catch (error) {
        console.error("GET programmes error:", error);

        return NextResponse.json(
            { error: "Unable to retrieve programmes." },
            { status: 500 }
        );
    }
}

// POST: Create a programme
export async function POST(
    request: NextRequest,
    { params }: RouteContext
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json(
                { error: "Unauthorized." },
                { status: 401 }
            );
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership) {
            return NextResponse.json(
                { error: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "This institution is not active." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { error: "You do not have permission to create programmes." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = programmeSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    error: "Invalid programme details.",
                    details: validation.error.flatten(),
                },
                { status: 400 }
            );
        }

        const {
            departmentId,
            name,
            code,
            qualification,
            duration,
            studyMode,
        } = validation.data;

        const department = await prisma.department.findFirst({
            where: {
                id: departmentId,
                institutionId: membership.institutionId,
            },
        });

        if (!department) {
            return NextResponse.json(
                { error: "Selected department was not found." },
                { status: 404 }
            );
        }

        const programme = await prisma.programme.create({
            data: {
                institutionId: membership.institutionId,
                departmentId,
                name,
                code,
                qualification,
                duration,
                studyMode,
            },
            include: {
                department: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        faculty: {
                            select: {
                                id: true,
                                name: true,
                                code: true,
                            },
                        },
                    },
                },
            },
        });

        return NextResponse.json(
            { programme, message: "Programme created successfully." },
            { status: 201 }
        );
    } catch (error: unknown) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2002"
        ) {
            return NextResponse.json(
                { error: "A programme with this code already exists." },
                { status: 409 }
            );
        }

        console.error("POST programme error:", error);

        return NextResponse.json(
            { error: "Unable to create programme." },
            { status: 500 }
        );
    }
}

// PATCH: Update a programme
export async function PATCH(
    request: NextRequest,
    { params }: RouteContext
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json(
                { error: "Unauthorized." },
                { status: 401 }
            );
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership) {
            return NextResponse.json(
                { error: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "This institution is not active." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { error: "You do not have permission to update programmes." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = updateProgrammeSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    error: "Invalid programme details.",
                    details: validation.error.flatten(),
                },
                { status: 400 }
            );
        }

        const {
            id,
            departmentId,
            name,
            code,
            qualification,
            duration,
            studyMode,
        } = validation.data;

        const existingProgramme = await prisma.programme.findFirst({
            where: {
                id,
                institutionId: membership.institutionId,
            },
        });

        if (!existingProgramme) {
            return NextResponse.json(
                { error: "Programme not found." },
                { status: 404 }
            );
        }

        const department = await prisma.department.findFirst({
            where: {
                id: departmentId,
                institutionId: membership.institutionId,
            },
        });

        if (!department) {
            return NextResponse.json(
                { error: "Selected department was not found." },
                { status: 404 }
            );
        }

        const programme = await prisma.programme.update({
            where: {
                institutionId_id: {
                    institutionId: membership.institutionId,
                    id,
                },
            },
            data: {
                departmentId,
                name,
                code,
                qualification,
                duration,
                studyMode,
            },
            include: {
                department: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        faculty: {
                            select: {
                                id: true,
                                name: true,
                                code: true,
                            },
                        },
                    },
                },
            },
        });

        return NextResponse.json({
            programme,
            message: "Programme updated successfully.",
        });
    } catch (error: unknown) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2002"
        ) {
            return NextResponse.json(
                { error: "A programme with this code already exists." },
                { status: 409 }
            );
        }

        console.error("PATCH programme error:", error);

        return NextResponse.json(
            { error: "Unable to update programme." },
            { status: 500 }
        );
    }
}

// DELETE: Delete a programme
export async function DELETE(
    request: NextRequest,
    { params }: RouteContext
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json(
                { error: "Unauthorized." },
                { status: 401 }
            );
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership) {
            return NextResponse.json(
                { error: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "This institution is not active." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { error: "You do not have permission to delete programmes." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = deleteProgrammeSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { error: "Invalid programme ID." },
                { status: 400 }
            );
        }

        const { id } = validation.data;

        const existingProgramme = await prisma.programme.findFirst({
            where: {
                id,
                institutionId: membership.institutionId,
            },
        });

        if (!existingProgramme) {
            return NextResponse.json(
                { error: "Programme not found." },
                { status: 404 }
            );
        }

        await prisma.programme.delete({
            where: {
                institutionId_id: {
                    institutionId: membership.institutionId,
                    id,
                },
            },
        });

        return NextResponse.json({
            message: "Programme deleted successfully.",
        });
    } catch (error: unknown) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2003"
        ) {
            return NextResponse.json(
                {
                    error: "This programme is linked to other records and cannot be deleted.",
                },
                { status: 409 }
            );
        }

        console.error("DELETE programme error:", error);

        return NextResponse.json(
            { error: "Unable to delete programme." },
            { status: 500 }
        );
    }
}
