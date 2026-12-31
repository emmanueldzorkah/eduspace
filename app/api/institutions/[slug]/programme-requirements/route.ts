
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
    params: Promise<{ slug: string }>;
}

const requirementSchema = z.object({
    programmeId: z.string().min(1),
    name: z.string().trim().min(2).max(200),
    description: z.string().trim().max(2000).optional(),
    type: z.enum([
        "TEXT",
        "NUMBER",
        "DATE",
        "SELECT",
        "MULTI_SELECT",
        "CHECKBOX",
        "FILE",
        "MULTIPLE_FILES",
    ]),
    isRequired: z.boolean().default(true),
    options: z.array(z.string().trim().min(1).max(200)).optional(),
    sortOrder: z.number().int().min(0).default(0),
});

export async function GET(request: Request, { params }: RouteParams) {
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

        if (!membership || membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "Institution not found or unavailable." },
                { status: 404 }
            );
        }

        const { searchParams } = new URL(request.url);
        const programmeId = searchParams.get("programmeId");

        if (!programmeId) {
            return NextResponse.json(
                { error: "Programme ID is required." },
                { status: 400 }
            );
        }

        const programme = await prisma.programme.findFirst({
            where: {
                id: programmeId,
                institutionId: membership.institutionId,
            },
            select: { id: true },
        });

        if (!programme) {
            return NextResponse.json(
                { error: "Programme not found." },
                { status: 404 }
            );
        }

        const requirements =
            await prisma.programmeAdmissionRequirement.findMany({
                where: {
                    institutionId: membership.institutionId,
                    programmeId,
                    isActive: true,
                },
                orderBy: { sortOrder: "asc" },
            });

        return NextResponse.json({ requirements });
    } catch (error) {
        console.error("Fetch programme requirements error:", error);

        return NextResponse.json(
            { error: "Unable to retrieve programme requirements." },
            { status: 500 }
        );
    }
}

export async function POST(request: Request, { params }: RouteParams) {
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

        if (!membership || membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "Institution not found or unavailable." },
                { status: 404 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { error: "You do not have permission to manage requirements." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = requirementSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    error: "Please check the requirement information.",
                    details: z.flattenError(validation.error),
                },
                { status: 400 }
            );
        }

        const data = validation.data;

        const programme = await prisma.programme.findFirst({
            where: {
                id: data.programmeId,
                institutionId: membership.institutionId,
            },
            select: { id: true },
        });

        if (!programme) {
            return NextResponse.json(
                { error: "Programme not found." },
                { status: 404 }
            );
        }

        if (
            (data.type === "SELECT" || data.type === "MULTI_SELECT") &&
            (!data.options || data.options.length === 0)
        ) {
            return NextResponse.json(
                { error: "Please provide options for this requirement." },
                { status: 400 }
            );
        }

        const requirement =
            await prisma.programmeAdmissionRequirement.create({
                data: {
                    institutionId: membership.institutionId,
                    programmeId: programme.id,
                    name: data.name,
                    description: data.description || null,
                    type: data.type,
                    isRequired: data.isRequired,
                    options:
                        data.type === "SELECT" ||
                            data.type === "MULTI_SELECT"
                            ? data.options
                            : undefined,
                    sortOrder: data.sortOrder,
                },
            });

        return NextResponse.json(
            {
                message: "Admission requirement created successfully.",
                requirement,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Create programme requirement error:", error);

        return NextResponse.json(
            { error: "Unable to create admission requirement." },
            { status: 500 }
        );
    }
}



export async function PATCH(request: Request, { params }: RouteParams) {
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

        if (!membership || membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "Institution not found or unavailable." },
                { status: 404 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { error: "You do not have permission to manage requirements." },
                { status: 403 }
            );
        }

        const body = await request.json();

        const updateSchema = requirementSchema
            .omit({ programmeId: true })
            .partial()
            .extend({
                id: z.string().min(1),
            });

        const validation = updateSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    error: "Please check the requirement information.",
                    details: z.flattenError(validation.error),
                },
                { status: 400 }
            );
        }

        const data = validation.data;

        const existing = await prisma.programmeAdmissionRequirement.findFirst({
            where: {
                id: data.id,
                institutionId: membership.institutionId,
            },
        });

        if (!existing) {
            return NextResponse.json(
                { error: "Admission requirement not found." },
                { status: 404 }
            );
        }

        const type = data.type ?? existing.type;

        if (
            (type === "SELECT" || type === "MULTI_SELECT") &&
            !(data.options ?? (Array.isArray(existing.options) ? existing.options : [])).length
        ) {
            return NextResponse.json(
                { error: "Please provide options for this requirement." },
                { status: 400 }
            );
        }

        const requirement =
            await prisma.programmeAdmissionRequirement.update({
                where: { id: existing.id },
                data: {
                    ...(data.name !== undefined && { name: data.name }),
                    ...(data.description !== undefined && {
                        description: data.description || null,
                    }),
                    ...(data.type !== undefined && { type: data.type }),
                    ...(data.isRequired !== undefined && {
                        isRequired: data.isRequired,
                    }),
                    ...(data.sortOrder !== undefined && {
                        sortOrder: data.sortOrder,
                    }),
                    ...(data.options !== undefined &&
                        (type === "SELECT" || type === "MULTI_SELECT") && {
                        options: data.options,
                        }),
                },
            });

        return NextResponse.json({
            message: "Admission requirement updated successfully.",
            requirement,
        });
    } catch (error) {
        console.error("Update programme requirement error:", error);

        return NextResponse.json(
            { error: "Unable to update admission requirement." },
            { status: 500 }
        );
    }
}



export async function DELETE(request: Request, { params }: RouteParams) {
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

        if (!membership || membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "Institution not found or unavailable." },
                { status: 404 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { error: "You do not have permission to manage requirements." },
                { status: 403 }
            );
        }

        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");

        if (!id) {
            return NextResponse.json(
                { error: "Requirement ID is required." },
                { status: 400 }
            );
        }

        const existing = await prisma.programmeAdmissionRequirement.findFirst({
            where: {
                id,
                institutionId: membership.institutionId,
            },
        });

        if (!existing) {
            return NextResponse.json(
                { error: "Admission requirement not found." },
                { status: 404 }
            );
        }

        await prisma.programmeAdmissionRequirement.update({
            where: { id: existing.id },
            data: { isActive: false },
        });

        return NextResponse.json({
            message: "Admission requirement deactivated successfully.",
        });
    } catch (error) {
        console.error("Deactivate programme requirement error:", error);

        return NextResponse.json(
            { error: "Unable to deactivate admission requirement." },
            { status: 500 }
        );
    }
}
