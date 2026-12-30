
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
    params: Promise<{ slug: string }>;
}

const courseSchema = z.object({
    code: z.string().trim().min(2).max(30).transform((value) => value.toUpperCase()),
    title: z.string().trim().min(2).max(200),
    description: z.string().trim().max(5000).optional().nullable(),
    creditHours: z.number().int().min(1).max(30),
    status: z.enum(["ACTIVE", "INACTIVE", "ARCHIVED"]).default("ACTIVE"),
});

// GET: List institution courses
export async function GET(
    _request: NextRequest,
    { params }: RouteParams
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership || membership.institution.status !== "ACTIVE") {
            return NextResponse.json({ message: "Access denied." }, { status: 403 });
        }

        const courses = await prisma.course.findMany({
            where: { institutionId: membership.institutionId },
            orderBy: { code: "asc" },
        });

        return NextResponse.json({ courses });
    } catch (error) {
        console.error("GET COURSES ERROR:", error);
        return NextResponse.json(
            { message: "Unable to retrieve courses." },
            { status: 500 }
        );
    }
}

// POST: Create a course
export async function POST(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership || membership.institution.status !== "ACTIVE") {
            return NextResponse.json({ message: "Access denied." }, { status: 403 });
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { message: "Only institution administrators can create courses." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const parsed = courseSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                { message: "Invalid course details.", errors: parsed.error.flatten() },
                { status: 400 }
            );
        }

        const course = await prisma.course.create({
            data: {
                institutionId: membership.institutionId,
                code: parsed.data.code,
                title: parsed.data.title,
                description: parsed.data.description || null,
                creditHours: parsed.data.creditHours,
                status: parsed.data.status,
            },
        });

        return NextResponse.json(
            { message: "Course created successfully.", course },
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
                { message: "A course with this code already exists." },
                { status: 409 }
            );
        }

        console.error("CREATE COURSE ERROR:", error);
        return NextResponse.json(
            { message: "Unable to create course." },
            { status: 500 }
        );
    }
}



// PATCH: Update an existing course
export async function PATCH(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership || membership.institution.status !== "ACTIVE") {
            return NextResponse.json({ message: "Access denied." }, { status: 403 });
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { message: "Only institution administrators can update courses." },
                { status: 403 }
            );
        }

        const body = await request.json();

        const updateSchema = courseSchema.extend({
            id: z.string().min(1),
        });

        const parsed = updateSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                { message: "Invalid course details.", errors: parsed.error.flatten() },
                { status: 400 }
            );
        }

        const { id, ...data } = parsed.data;

        const existingCourse = await prisma.course.findFirst({
            where: {
                id,
                institutionId: membership.institutionId,
            },
        });

        if (!existingCourse) {
            return NextResponse.json(
                { message: "Course not found." },
                { status: 404 }
            );
        }

        const course = await prisma.course.update({
            where: {
                institutionId_id: {
                    institutionId: membership.institutionId,
                    id,
                },
            },
            data: {
                code: data.code,
                title: data.title,
                description: data.description || null,
                creditHours: data.creditHours,
                status: data.status,
            },
        });

        return NextResponse.json({
            message: "Course updated successfully.",
            course,
        });
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2002"
        ) {
            return NextResponse.json(
                { message: "A course with this code already exists." },
                { status: 409 }
            );
        }

        console.error("UPDATE COURSE ERROR:", error);
        return NextResponse.json(
            { message: "Unable to update course." },
            { status: 500 }
        );
    }
}

// DELETE: Remove a course
export async function DELETE(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership || membership.institution.status !== "ACTIVE") {
            return NextResponse.json({ message: "Access denied." }, { status: 403 });
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { message: "Only institution administrators can delete courses." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const id = z.string().min(1).safeParse(body.id);

        if (!id.success) {
            return NextResponse.json(
                { message: "A valid course ID is required." },
                { status: 400 }
            );
        }

        const existingCourse = await prisma.course.findFirst({
            where: {
                id: id.data,
                institutionId: membership.institutionId,
            },
        });

        if (!existingCourse) {
            return NextResponse.json(
                { message: "Course not found." },
                { status: 404 }
            );
        }

        await prisma.course.delete({
            where: {
                institutionId_id: {
                    institutionId: membership.institutionId,
                    id: id.data,
                },
            },
        });

        return NextResponse.json({
            message: "Course deleted successfully.",
        });
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2003"
        ) {
            return NextResponse.json(
                { message: "This course is assigned to a programme and cannot be deleted." },
                { status: 409 }
            );
        }

        console.error("DELETE COURSE ERROR:", error);
        return NextResponse.json(
            { message: "Unable to delete course." },
            { status: 500 }
        );
    }
}
