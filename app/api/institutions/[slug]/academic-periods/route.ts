
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

interface RouteParams {
    params: Promise<{ slug: string }>;
}

const periodSchema = z
    .object({
        academicYearId: z.string().min(1),
        name: z.string().trim().min(2).max(100),
        sequence: z.number().int().positive(),
        startDate: z.coerce.date(),
        endDate: z.coerce.date(),
        status: z.enum(["UPCOMING", "ACTIVE", "COMPLETED"]).optional(),
    })
    .refine((data) => data.startDate < data.endDate, {
        message: "The end date must be after the start date.",
        path: ["endDate"],
    });

const updatePeriodSchema = periodSchema.extend({
    id: z.string().min(1),
});

const deletePeriodSchema = z.object({
    id: z.string().min(1),
});

// GET: List academic periods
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

        const academicPeriods = await prisma.academicPeriod.findMany({
            where: {
                institutionId: membership.institutionId,
            },
            include: {
                academicYear: {
                    select: {
                        id: true,
                        name: true,
                        startDate: true,
                        endDate: true,
                    },
                },
            },
            orderBy: [
                { academicYear: { startDate: "desc" } },
                { sequence: "asc" },
            ],
        });

        return NextResponse.json({ academicPeriods });
    } catch (error) {
        console.error("GET academic periods error:", error);

        return NextResponse.json(
            { message: "Failed to retrieve academic periods." },
            { status: 500 }
        );
    }
}

// POST: Create an academic period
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
                { message: "You do not have permission to create academic periods." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = periodSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    message: "Invalid academic period details.",
                    errors: validation.error.flatten(),
                },
                { status: 400 }
            );
        }

        const data = validation.data;

        const academicYear = await prisma.academicYear.findFirst({
            where: {
                id: data.academicYearId,
                institutionId: membership.institutionId,
            },
        });

        if (!academicYear) {
            return NextResponse.json(
                { message: "Academic year not found." },
                { status: 404 }
            );
        }

        if (
            data.startDate < academicYear.startDate ||
            data.endDate > academicYear.endDate
        ) {
            return NextResponse.json(
                {
                    message:
                        "The academic period dates must fall within the selected academic year.",
                },
                { status: 400 }
            );
        }

        const academicPeriod = await prisma.academicPeriod.create({
            data: {
                institutionId: membership.institutionId,
                academicYearId: data.academicYearId,
                name: data.name,
                sequence: data.sequence,
                startDate: data.startDate,
                endDate: data.endDate,
                status: data.status ?? "UPCOMING",
            },
            include: {
                academicYear: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        });

        return NextResponse.json(
            {
                message: "Academic period created successfully.",
                academicPeriod,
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
                {
                    message:
                        "A period with this name or sequence already exists in this academic year.",
                },
                { status: 409 }
            );
        }

        console.error("POST academic period error:", error);

        return NextResponse.json(
            { message: "Failed to create academic period." },
            { status: 500 }
        );
    }
}

// PATCH: Update an academic period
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
                { message: "You do not have permission to update academic periods." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = updatePeriodSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    message: "Invalid academic period details.",
                    errors: validation.error.flatten(),
                },
                { status: 400 }
            );
        }

        const { id, ...data } = validation.data;

        const existingPeriod = await prisma.academicPeriod.findFirst({
            where: {
                id,
                institutionId: membership.institutionId,
            },
        });

        if (!existingPeriod) {
            return NextResponse.json(
                { message: "Academic period not found." },
                { status: 404 }
            );
        }

        const academicYear = await prisma.academicYear.findFirst({
            where: {
                id: data.academicYearId,
                institutionId: membership.institutionId,
            },
        });

        if (!academicYear) {
            return NextResponse.json(
                { message: "Academic year not found." },
                { status: 404 }
            );
        }

        if (
            data.startDate < academicYear.startDate ||
            data.endDate > academicYear.endDate
        ) {
            return NextResponse.json(
                {
                    message:
                        "The academic period dates must fall within the selected academic year.",
                },
                { status: 400 }
            );
        }

        const academicPeriod = await prisma.academicPeriod.update({
            where: {
                id,
            },
            data: {
                academicYearId: data.academicYearId,
                name: data.name,
                sequence: data.sequence,
                startDate: data.startDate,
                endDate: data.endDate,
                status: data.status ?? existingPeriod.status,
            },
            include: {
                academicYear: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        });

        return NextResponse.json({
            message: "Academic period updated successfully.",
            academicPeriod,
        });
    } catch (error) {
        if (
            error &&
            typeof error === "object" &&
            "code" in error &&
            error.code === "P2002"
        ) {
            return NextResponse.json(
                {
                    message:
                        "A period with this name or sequence already exists in this academic year.",
                },
                { status: 409 }
            );
        }

        console.error("PATCH academic period error:", error);

        return NextResponse.json(
            { message: "Failed to update academic period." },
            { status: 500 }
        );
    }
}

// DELETE: Delete an academic period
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
                { message: "You do not have permission to delete academic periods." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = deletePeriodSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { message: "A valid academic period ID is required." },
                { status: 400 }
            );
        }

        const existingPeriod = await prisma.academicPeriod.findFirst({
            where: {
                id: validation.data.id,
                institutionId: membership.institutionId,
            },
        });

        if (!existingPeriod) {
            return NextResponse.json(
                { message: "Academic period not found." },
                { status: 404 }
            );
        }

        await prisma.academicPeriod.delete({
            where: {
                id: existingPeriod.id,
            },
        });

        return NextResponse.json({
            message: "Academic period deleted successfully.",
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
                        "This academic period is linked to other records and cannot be deleted.",
                },
                { status: 409 }
            );
        }

        console.error("DELETE academic period error:", error);

        return NextResponse.json(
            { message: "Failed to delete academic period." },
            { status: 500 }
        );
    }
}
