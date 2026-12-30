
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

interface RouteParams {
    params: Promise<{ slug: string }>;
}

const academicYearSchema = z
    .object({
        name: z.string().trim().min(2).max(100),
        startDate: z.coerce.date(),
        endDate: z.coerce.date(),
        status: z
            .enum(["PLANNING", "ACTIVE", "COMPLETED", "ARCHIVED"])
            .optional(),
    })
    .refine((data) => data.startDate < data.endDate, {
        message: "The end date must be after the start date.",
        path: ["endDate"],
    });

const updateAcademicYearSchema = academicYearSchema.extend({
    id: z.string().min(1),
});

// GET: List academic years
export async function GET(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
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

        if (!membership || membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { message: "Institution access denied." },
                { status: 403 }
            );
        }

        const academicYears = await prisma.academicYear.findMany({
            where: {
                institutionId: membership.institutionId,
            },
            include: {
                periods: {
                    orderBy: {
                        sequence: "asc",
                    },
                },
            },
            orderBy: {
                startDate: "desc",
            },
        });

        return NextResponse.json({ academicYears });
    } catch (error) {
        console.error("GET academic years error:", error);

        return NextResponse.json(
            { message: "Failed to retrieve academic years." },
            { status: 500 }
        );
    }
}

// POST: Create an academic year
export async function POST(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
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

        if (!membership || membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { message: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { message: "You do not have permission to create academic years." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = academicYearSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    message: "Invalid academic year details.",
                    errors: validation.error.flatten(),
                },
                { status: 400 }
            );
        }

        const data = validation.data;

        const academicYear = await prisma.academicYear.create({
            data: {
                institutionId: membership.institutionId,
                name: data.name,
                startDate: data.startDate,
                endDate: data.endDate,
                status: data.status ?? "PLANNING",
            },
            include: {
                periods: true,
            },
        });

        return NextResponse.json(
            {
                message: "Academic year created successfully.",
                academicYear,
            },
            { status: 201 }
        );
    } catch (error) {
        if (
            error &&
            typeof error === "object" &&
            "code" in error &&
            error.code === "P2002"
        ) {
            return NextResponse.json(
                { message: "An academic year with this name already exists." },
                { status: 409 }
            );
        }

        console.error("POST academic year error:", error);

        return NextResponse.json(
            { message: "Failed to create academic year." },
            { status: 500 }
        );
    }
}

// PATCH: Update an academic year
export async function PATCH(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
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

        if (!membership || membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { message: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { message: "You do not have permission to update academic years." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = updateAcademicYearSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    message: "Invalid academic year details.",
                    errors: validation.error.flatten(),
                },
                { status: 400 }
            );
        }

        const { id, ...data } = validation.data;

        const existingYear = await prisma.academicYear.findUnique({
            where: {
                institutionId_id: {
                    institutionId: membership.institutionId,
                    id,
                },
            },
        });

        if (!existingYear) {
            return NextResponse.json(
                { message: "Academic year not found." },
                { status: 404 }
            );
        }

        const academicYear = await prisma.academicYear.update({
            where: {
                institutionId_id: {
                    institutionId: membership.institutionId,
                    id,
                },
            },
            data: {
                name: data.name,
                startDate: data.startDate,
                endDate: data.endDate,
                status: data.status ?? existingYear.status,
            },
            include: {
                periods: {
                    orderBy: {
                        sequence: "asc",
                    },
                },
            },
        });

        return NextResponse.json({
            message: "Academic year updated successfully.",
            academicYear,
        });
    } catch (error) {
        if (
            error &&
            typeof error === "object" &&
            "code" in error &&
            error.code === "P2002"
        ) {
            return NextResponse.json(
                { message: "An academic year with this name already exists." },
                { status: 409 }
            );
        }

        console.error("PATCH academic year error:", error);

        return NextResponse.json(
            { message: "Failed to update academic year." },
            { status: 500 }
        );
    }
}

// DELETE: Delete an academic year
export async function DELETE(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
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

        if (!membership || membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { message: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { message: "You do not have permission to delete academic years." },
                { status: 403 }
            );
        }

        const body = await request.json();

        const validation = z
            .object({
                id: z.string().min(1),
            })
            .safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { message: "A valid academic year ID is required." },
                { status: 400 }
            );
        }

        const academicYear = await prisma.academicYear.findUnique({
            where: {
                institutionId_id: {
                    institutionId: membership.institutionId,
                    id: validation.data.id,
                },
            },
        });

        if (!academicYear) {
            return NextResponse.json(
                { message: "Academic year not found." },
                { status: 404 }
            );
        }

        await prisma.academicYear.delete({
            where: {
                institutionId_id: {
                    institutionId: membership.institutionId,
                    id: validation.data.id,
                },
            },
        });

        return NextResponse.json({
            message: "Academic year deleted successfully.",
        });
    } catch (error) {
        if (
            error &&
            typeof error === "object" &&
            "code" in error &&
            error.code === "P2003"
        ) {
            return NextResponse.json(
                {
                    message:
                        "This academic year is linked to other records and cannot be deleted.",
                },
                { status: 409 }
            );
        }

        console.error("DELETE academic year error:", error);

        return NextResponse.json(
            { message: "Failed to delete academic year." },
            { status: 500 }
        );
    }
}
