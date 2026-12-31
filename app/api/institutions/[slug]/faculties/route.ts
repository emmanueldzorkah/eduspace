
import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const facultySchema = z.object({
    campusId: z.string().min(1, "Please select a campus."),
    name: z.string().trim().min(2).max(150),
    code: z.string()
        .trim()
        .min(2)
        .max(20)
        .regex(/^[a-zA-Z0-9_-]+$/, "Faculty code contains invalid characters.")
        .transform((value) => value.toUpperCase()),
});

// GET: Retrieve faculties belonging to the institution
export async function GET(
    request: NextRequest,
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

        const faculties = await prisma.faculty.findMany({
            where: {
                institutionId: membership.institutionId,
            },
            include: {
                campus: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                    },
                },
                _count: {
                    select: {
                        departments: true,
                    },
                },
            },
            orderBy: {
                name: "asc",
            },
        });

        return Response.json({ faculties });
    } catch (error) {
        console.error("Get faculties error:", error);

        return Response.json(
            { message: "Unable to retrieve faculties." },
            { status: 500 }
        );
    }
}

// POST: Create a faculty
export async function POST(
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
                { message: "Only institution administrators can create faculties." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = facultySchema.safeParse(body);

        if (!validation.success) {
            return Response.json(
                {
                    message: validation.error.issues[0]?.message || "Invalid faculty details.",
                },
                { status: 400 }
            );
        }

        const { campusId, name, code } = validation.data;

        const campus = await prisma.campus.findFirst({
            where: {
                id: campusId,
                institutionId: membership.institutionId,
            },
        });

        if (!campus) {
            return Response.json(
                { message: "Selected campus was not found." },
                { status: 404 }
            );
        }

        const faculty = await prisma.faculty.create({
            data: {
                institutionId: membership.institutionId,
                campusId,
                name,
                code,
            },
            include: {
                campus: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                    },
                },
                _count: {
                    select: {
                        departments: true,
                    },
                },
            },
        });

        return Response.json(
            {
                message: "Faculty created successfully.",
                faculty,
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
            return Response.json(
                { message: "A faculty with this code already exists in your institution." },
                { status: 409 }
            );
        }

        console.error("Create faculty error:", error);

        return Response.json(
            { message: "Unable to create faculty." },
            { status: 500 }
        );
    }
}



const updateFacultySchema = z.object({
    id: z.string().min(1),
    campusId: z.string().min(1),
    name: z.string().trim().min(2).max(150),
    code: z.string()
        .trim()
        .min(2)
        .max(20)
        .regex(/^[a-zA-Z0-9_-]+$/, "Faculty code contains invalid characters.")
        .transform((value) => value.toUpperCase()),
});

// PATCH: Update an existing faculty
export async function PATCH(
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
                { message: "Only institution administrators can update faculties." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = updateFacultySchema.safeParse(body);

        if (!validation.success) {
            return Response.json(
                {
                    message:
                        validation.error.issues[0]?.message ||
                        "Invalid faculty details.",
                },
                { status: 400 }
            );
        }

        const { id, campusId, name, code } = validation.data;

        const existingFaculty = await prisma.faculty.findFirst({
            where: {
                id,
                institutionId: membership.institutionId,
            },
        });

        if (!existingFaculty) {
            return Response.json(
                { message: "Faculty not found." },
                { status: 404 }
            );
        }

        const campus = await prisma.campus.findFirst({
            where: {
                id: campusId,
                institutionId: membership.institutionId,
            },
        });

        if (!campus) {
            return Response.json(
                { message: "Selected campus was not found." },
                { status: 404 }
            );
        }

        const faculty = await prisma.faculty.update({
            where: {
                institutionId_id: {
                    institutionId: membership.institutionId,
                    id,
                },
            },
            data: {
                campusId,
                name,
                code,
            },
            include: {
                campus: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                    },
                },
                _count: {
                    select: {
                        departments: true,
                    },
                },
            },
        });

        return Response.json({
            message: "Faculty updated successfully.",
            faculty,
        });
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2002"
        ) {
            return Response.json(
                {
                    message:
                        "A faculty with this code already exists in your institution.",
                },
                { status: 409 }
            );
        }

        console.error("Update faculty error:", error);

        return Response.json(
            { message: "Unable to update faculty." },
            { status: 500 }
        );
    }
}

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        const session = await getCurrentUser();

        if (!session) {
            return Response.json(
                { error: "Unauthorized." },
                { status: 401 }
            );
        }

        const { slug } = await params;

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership) {
            return Response.json(
                { error: "You do not have access to this institution." },
                { status: 403 }
            );
        }

        if (membership.institution.status !== "ACTIVE") {
            return Response.json(
                { error: "This institution is not active." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return Response.json(
                { error: "You are not authorised to delete faculties." },
                { status: 403 }
            );
        }

        const body = await request.json();

        if (!body || typeof body.id !== "string" || !body.id.trim()) {
            return Response.json(
                { error: "A valid faculty ID is required." },
                { status: 400 }
            );
        }

        const faculty = await prisma.faculty.findFirst({
            where: {
                id: body.id,
                institutionId: membership.institutionId,
            },
            include: {
                departments: {
                    select: { id: true },
                    take: 1,
                },
            },
        });

        if (!faculty) {
            return Response.json(
                { error: "Faculty not found." },
                { status: 404 }
            );
        }

        if (faculty.departments.length > 0) {
            return Response.json(
                {
                    error: "This faculty cannot be deleted because it has departments assigned to it. Delete or reassign those departments first.",
                },
                { status: 409 }
            );
        }

        await prisma.faculty.delete({
            where: {
                institutionId_id: {
                    institutionId: membership.institutionId,
                    id: body.id,
                },
            },
        });

        return Response.json({
            message: "Faculty deleted successfully.",
        });
    } catch (error) {
        console.error("Faculty deletion error:", error);

        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2003"
        ) {
            return Response.json(
                {
                    error: "This faculty cannot be deleted because it is still being used by other records.",
                },
                { status: 409 }
            );
        }

        return Response.json(
            { error: "An unexpected error occurred while deleting the faculty." },
            { status: 500 }
        );
    }
  }