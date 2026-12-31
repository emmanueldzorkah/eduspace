
import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const departmentSchema = z.object({
    facultyId: z.string().min(1, "Please select a faculty."),
    name: z.string().trim().min(2).max(150),
    code: z.string()
        .trim()
        .min(2)
        .max(20)
        .regex(/^[a-zA-Z0-9_-]+$/, "Department code contains invalid characters.")
        .transform((value) => value.toUpperCase()),
});

const updateDepartmentSchema = departmentSchema.extend({
    id: z.string().min(1),
});

const deleteDepartmentSchema = z.object({
    id: z.string().min(1),
});

// GET: Retrieve departments
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return Response.json({ message: "Unauthorized." }, { status: 401 });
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

        const departments = await prisma.department.findMany({
            where: { institutionId: membership.institutionId },
            include: {
                faculty: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                    },
                },
            },
            orderBy: { name: "asc" },
        });

        return Response.json({ departments });
    } catch (error) {
        console.error("Get departments error:", error);
        return Response.json(
            { message: "Unable to retrieve departments." },
            { status: 500 }
        );
    }
}

// POST: Create department
export async function POST(
    request: Request,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return Response.json({ message: "Unauthorized." }, { status: 401 });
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
                { message: "Only institution administrators can create departments." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = departmentSchema.safeParse(body);

        if (!validation.success) {
            return Response.json(
                { message: validation.error.issues[0]?.message || "Invalid department details." },
                { status: 400 }
            );
        }

        const { facultyId, name, code } = validation.data;

        const faculty = await prisma.faculty.findFirst({
            where: {
                id: facultyId,
                institutionId: membership.institutionId,
            },
        });

        if (!faculty) {
            return Response.json(
                { message: "Selected faculty was not found." },
                { status: 404 }
            );
        }

        const department = await prisma.department.create({
            data: {
                institutionId: membership.institutionId,
                facultyId,
                name,
                code,
            },
            include: {
                faculty: {
                    select: { id: true, name: true, code: true },
                },
            },
        });

        return Response.json(
            { message: "Department created successfully.", department },
            { status: 201 }
        );
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2002"
        ) {
            return Response.json(
                { message: "A department with this code already exists in the selected faculty." },
                { status: 409 }
            );
        }

        console.error("Create department error:", error);
        return Response.json(
            { message: "Unable to create department." },
            { status: 500 }
        );
    }
}

// PATCH: Update department
export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return Response.json({ message: "Unauthorized." }, { status: 401 });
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
                { message: "Only institution administrators can update departments." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = updateDepartmentSchema.safeParse(body);

        if (!validation.success) {
            return Response.json(
                { message: validation.error.issues[0]?.message || "Invalid department details." },
                { status: 400 }
            );
        }

        const { id, facultyId, name, code } = validation.data;

        const existingDepartment = await prisma.department.findFirst({
            where: {
                id,
                institutionId: membership.institutionId,
            },
        });

        if (!existingDepartment) {
            return Response.json(
                { message: "Department not found." },
                { status: 404 }
            );
        }

        const faculty = await prisma.faculty.findFirst({
            where: {
                id: facultyId,
                institutionId: membership.institutionId,
            },
        });

        if (!faculty) {
            return Response.json(
                { message: "Selected faculty was not found." },
                { status: 404 }
            );
        }

        const department = await prisma.department.update({
            where: {
                institutionId_id: {
                    institutionId: membership.institutionId,
                    id,
                },
              },
            data: {
                facultyId,
                name,
                code,
            },
            include: {
                faculty: {
                    select: { id: true, name: true, code: true },
                },
            },
        });

        return Response.json({
            message: "Department updated successfully.",
            department,
        });
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2002"
        ) {
            return Response.json(
                { message: "A department with this code already exists in the selected faculty." },
                { status: 409 }
            );
        }

        console.error("Update department error:", error);
        return Response.json(
            { message: "Unable to update department." },
            { status: 500 }
        );
    }
}

// DELETE: Delete department
export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return Response.json({ message: "Unauthorized." }, { status: 401 });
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
                { message: "Only institution administrators can delete departments." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = deleteDepartmentSchema.safeParse(body);

        if (!validation.success) {
            return Response.json(
                { message: "A valid department ID is required." },
                { status: 400 }
            );
        }

        const { id } = validation.data;

        const department = await prisma.department.findFirst({
            where: {
                id,
                institutionId: membership.institutionId,
            },
        });

        if (!department) {
            return Response.json(
                { message: "Department not found." },
                { status: 404 }
            );
        }

        await prisma.department.delete({
            where: {
                institutionId_id: {
                    institutionId: membership.institutionId,
                    id,
                },
            },
        });

        return Response.json({
            message: "Department deleted successfully.",
        });
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2003"
        ) {
            return Response.json(
                { message: "This department cannot be deleted because other records are assigned to it." },
                { status: 409 }
            );
        }

        console.error("Delete department error:", error);
        return Response.json(
            { message: "Unable to delete department." },
            { status: 500 }
        );
    }
}
