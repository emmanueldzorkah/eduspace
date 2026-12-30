
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

interface RouteContext {
    params: Promise<{ slug: string }>;
}

const campusSchema = z.object({
    name: z.string().trim().min(2).max(150),
    code: z.string().trim().min(2).max(20)
        .regex(/^[a-zA-Z0-9_-]+$/, "Campus code contains invalid characters.")
        .transform((value) => value.toUpperCase()),
    address: z.string().trim().max(500).optional(),
    isMainCampus: z.boolean().default(false),
});

// GET: Retrieve campuses belonging to the institution.
export async function GET(
    request: NextRequest,
    { params }: RouteContext
) {
    try {
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json(
                { message: "Please sign in." },
                { status: 401 }
            );
        }

        const { slug } = await params;

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (
            !membership ||
            membership.status !== "ACTIVE" ||
            membership.institution.status !== "ACTIVE"
        ) {
            return NextResponse.json(
                { message: "Institution access denied." },
                { status: 403 }
            );
        }

        const campuses = await prisma.campus.findMany({
            where: {
                institutionId: membership.institutionId,
            },
            orderBy: [
                { isMainCampus: "desc" },
                { name: "asc" },
            ],
        });

        return NextResponse.json({ campuses });
    } catch (error) {
        console.error("Campus retrieval error:", error);

        return NextResponse.json(
            { message: "Unable to retrieve campuses." },
            { status: 500 }
        );
    }
}

// POST: Create a new campus.
export async function POST(
    request: NextRequest,
    { params }: RouteContext
) {
    try {
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json(
                { message: "Please sign in." },
                { status: 401 }
            );
        }

        const { slug } = await params;

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (
            !membership ||
            membership.status !== "ACTIVE" ||
            membership.institution.status !== "ACTIVE"
        ) {
            return NextResponse.json(
                { message: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { message: "Only institution administrators can create campuses." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = campusSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    message: "Please check the information entered.",
                    errors: validation.error.flatten().fieldErrors,
                },
                { status: 400 }
            );
        }

        const data = validation.data;

        const campus = await prisma.$transaction(async (tx) => {
            if (data.isMainCampus) {
                await tx.campus.updateMany({
                    where: {
                        institutionId: membership.institutionId,
                        isMainCampus: true,
                    },
                    data: {
                        isMainCampus: false,
                    },
                });
            }

            return tx.campus.create({
                data: {
                    institutionId: membership.institutionId,
                    name: data.name,
                    code: data.code,
                    address: data.address || null,
                    isMainCampus: data.isMainCampus,
                },
            });
        });

        return NextResponse.json(
            {
                message: "Campus created successfully.",
                campus,
            },
            { status: 201 }
        );
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2002"
        ) {
            return NextResponse.json(
                { message: "A campus with this code already exists." },
                { status: 409 }
            );
        }

        console.error("Campus creation error:", error);

        return NextResponse.json(
            { message: "Unable to create campus." },
            { status: 500 }
        );
    }
}


const updateCampusSchema = z.object({
    id: z.string().min(1),
    name: z.string().trim().min(2).max(150),
    code: z.string()
        .trim()
        .min(2)
        .max(20)
        .regex(/^[a-zA-Z0-9_-]+$/)
        .transform((value) => value.toUpperCase()),
    address: z.string().trim().max(500).optional(),
    isMainCampus: z.boolean(),
});

// PATCH: Update an existing campus.
export async function PATCH(
    request: NextRequest,
    { params }: RouteContext
) {
    try {
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json(
                { message: "Please sign in." },
                { status: 401 }
            );
        }

        const { slug } = await params;

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (
            !membership ||
            membership.status !== "ACTIVE" ||
            membership.institution.status !== "ACTIVE"
        ) {
            return NextResponse.json(
                { message: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { message: "Only institution administrators can update campuses." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = updateCampusSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    message: "Please check the information entered.",
                    errors: validation.error.flatten().fieldErrors,
                },
                { status: 400 }
            );
        }

        const data = validation.data;

        const existingCampus = await prisma.campus.findFirst({
            where: {
                id: data.id,
                institutionId: membership.institutionId,
            },
        });

        if (!existingCampus) {
            return NextResponse.json(
                { message: "Campus not found." },
                { status: 404 }
            );
        }

        const campus = await prisma.$transaction(async (tx) => {
            if (data.isMainCampus) {
                await tx.campus.updateMany({
                    where: {
                        institutionId: membership.institutionId,
                        isMainCampus: true,
                        id: { not: data.id },
                    },
                    data: {
                        isMainCampus: false,
                    },
                });
            }

            return tx.campus.update({
                where: {
                    id: data.id,
                },
                data: {
                    name: data.name,
                    code: data.code,
                    address: data.address || null,
                    isMainCampus: data.isMainCampus,
                },
            });
        });

        return NextResponse.json({
            message: "Campus updated successfully.",
            campus,
        });
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2002"
        ) {
            return NextResponse.json(
                { message: "A campus with this code already exists." },
                { status: 409 }
            );
        }

        console.error("Campus update error:", error);

        return NextResponse.json(
            { message: "Unable to update campus." },
            { status: 500 }
        );
    }
}


export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return Response.json(
                { message: "Unauthorized." },
                { status: 401 }
            );
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership || membership.status !== "ACTIVE") {
            return Response.json(
                { message: "You do not have access to this institution." },
                { status: 403 }
            );
        }

        if (membership.institution.status !== "ACTIVE") {
            return Response.json(
                { message: "This institution is not active." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return Response.json(
                { message: "Only institution administrators can delete campuses." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const id = body.id;

        if (typeof id !== "string" || !id.trim()) {
            return Response.json(
                { message: "A valid campus ID is required." },
                { status: 400 }
            );
        }

        const campus = await prisma.campus.findFirst({
            where: {
                id,
                institutionId: membership.institutionId,
            },
            include: {
                faculties: {
                    select: { id: true },
                    take: 1,
                },
            },
        });

        if (!campus) {
            return Response.json(
                { message: "Campus not found." },
                { status: 404 }
            );
        }

        if (campus.faculties.length > 0) {
            return Response.json(
                {
                    message:
                        "This campus cannot be deleted because it has faculties. Remove or reassign its faculties first.",
                },
                { status: 409 }
            );
        }

        await prisma.campus.delete({
            where: {
                institutionId_id: {
                    institutionId: membership.institutionId,
                    id,
                },
            },
        });

        return Response.json({
            message: "Campus deleted successfully.",
        });
    } catch (error) {
        console.error("Delete campus error:", error);

        return Response.json(
            { message: "An error occurred while deleting the campus." },
            { status: 500 }
        );
    }
}
