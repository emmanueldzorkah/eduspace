
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
    params: Promise<{ slug: string }>;
}

const admissionCycleSchema = z.object({
    academicYearId: z.string().min(1),
    name: z.string().trim().min(3).max(200),
    description: z.string().trim().max(2000).optional(),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
}).refine(
    (data) => data.endDate > data.startDate,
    {
        message: "End date must be after start date.",
        path: ["endDate"],
    }
);

export async function GET(request: Request, { params }: RouteParams) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership) {
            return NextResponse.json({ error: "Institution access denied." }, { status: 403 });
        }

        if (membership.institution.status !== "ACTIVE") {
            return NextResponse.json({ error: "Institution is not active." }, { status: 403 });
        }

        const cycles = await prisma.admissionCycle.findMany({
            where: {
                institutionId: membership.institutionId,
            },
            include: {
                academicYear: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                _count: {
                    select: {
                        applications: true,
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        });

        return NextResponse.json({ cycles });
    } catch (error) {
        console.error("Get admission cycles error:", error);

        return NextResponse.json(
            { error: "Unable to retrieve admission cycles." },
            { status: 500 }
        );
    }
}

export async function POST(request: Request, { params }: RouteParams) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership) {
            return NextResponse.json({ error: "Institution access denied." }, { status: 403 });
        }

        if (membership.institution.status !== "ACTIVE") {
            return NextResponse.json({ error: "Institution is not active." }, { status: 403 });
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { error: "You do not have permission to create admission cycles." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = admissionCycleSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    error: "Please check the information provided.",
                    details: z.flattenError(validation.error),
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
                { error: "Academic year not found." },
                { status: 404 }
            );
        }

        if (
            data.startDate < academicYear.startDate ||
            data.endDate > academicYear.endDate
        ) {
            return NextResponse.json(
                { error: "Admission dates must fall within the selected academic year." },
                { status: 400 }
            );
        }

        const cycle = await prisma.admissionCycle.create({
            data: {
                institutionId: membership.institutionId,
                academicYearId: data.academicYearId,
                name: data.name,
                description: data.description || null,
                startDate: data.startDate,
                endDate: data.endDate,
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
                message: "Admission cycle created successfully.",
                cycle,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Create admission cycle error:", error);

        return NextResponse.json(
            { error: "Unable to create admission cycle." },
            { status: 500 }
        );
    }
}



export async function PATCH(request: Request, { params }: RouteParams) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership || membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { error: "You do not have permission to update admission cycles." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const cycleId = body.id;

        if (typeof cycleId !== "string" || !cycleId.trim()) {
            return NextResponse.json(
                { error: "Admission cycle ID is required." },
                { status: 400 }
            );
        }

        const validation = admissionCycleSchema.safeParse({
            academicYearId: body.academicYearId,
            name: body.name,
            description: body.description,
            startDate: body.startDate,
            endDate: body.endDate,
        });

        if (!validation.success) {
            return NextResponse.json(
                {
                    error: "Please check the information provided.",
                    details: z.flattenError(validation.error),
                },
                { status: 400 }
            );
        }

        const data = validation.data;

        const existingCycle = await prisma.admissionCycle.findFirst({
            where: {
                id: cycleId,
                institutionId: membership.institutionId,
            },
        });

        if (!existingCycle) {
            return NextResponse.json(
                { error: "Admission cycle not found." },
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
                { error: "Academic year not found." },
                { status: 404 }
            );
        }

        if (
            data.startDate < academicYear.startDate ||
            data.endDate > academicYear.endDate
        ) {
            return NextResponse.json(
                { error: "Admission dates must fall within the selected academic year." },
                { status: 400 }
            );
        }

        const cycle = await prisma.admissionCycle.update({
            where: {
                id: existingCycle.id,
            },
            data: {
                academicYearId: data.academicYearId,
                name: data.name,
                description: data.description || null,
                startDate: data.startDate,
                endDate: data.endDate,
            },
            include: {
                academicYear: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                _count: {
                    select: {
                        applications: true,
                    },
                },
            },
        });

        return NextResponse.json({
            message: "Admission cycle updated successfully.",
            cycle,
        });
    } catch (error) {
        console.error("Update admission cycle error:", error);

        return NextResponse.json(
            { error: "Unable to update admission cycle." },
            { status: 500 }
        );
    }
}


export async function DELETE(request: Request, { params }: RouteParams) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership || membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { error: "You do not have permission to delete admission cycles." },
                { status: 403 }
            );
        }

        const { searchParams } = new URL(request.url);
        const cycleId = searchParams.get("id");

        if (!cycleId) {
            return NextResponse.json(
                { error: "Admission cycle ID is required." },
                { status: 400 }
            );
        }

        const cycle = await prisma.admissionCycle.findFirst({
            where: {
                id: cycleId,
                institutionId: membership.institutionId,
            },
            include: {
                _count: {
                    select: {
                        applications: true,
                    },
                },
            },
        });

        if (!cycle) {
            return NextResponse.json(
                { error: "Admission cycle not found." },
                { status: 404 }
            );
        }

        if (cycle._count.applications > 0) {
            return NextResponse.json(
                {
                    error: "This admission cycle cannot be deleted because it already has applications.",
                },
                { status: 409 }
            );
        }

        await prisma.admissionCycle.delete({
            where: {
                id: cycle.id,
            },
        });

        return NextResponse.json({
            message: "Admission cycle deleted successfully.",
        });
    } catch (error) {
        console.error("Delete admission cycle error:", error);

        return NextResponse.json(
            { error: "Unable to delete admission cycle." },
            { status: 500 }
        );
    }
}
