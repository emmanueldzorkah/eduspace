
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const statusSchema = z.object({
    status: z.enum([
        "ACTIVE",
        "DEFERRED",
        "SUSPENDED",
        "WITHDRAWN",
        "GRADUATED",
    ]),
});

interface RouteContext {
    params: Promise<{
        slug: string;
        studentId: string;
    }>;
}

export async function PATCH(
    request: NextRequest,
    { params }: RouteContext
) {
    try {
        const { slug, studentId } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json(
                { error: "You must be logged in." },
                { status: 401 }
            );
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
                { error: "You are not authorised to change student status." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = statusSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { error: "Invalid student status." },
                { status: 400 }
            );
        }

        const existingStudent = await prisma.student.findFirst({
            where: {
                id: studentId,
                institutionId: membership.institutionId,
            },
        });

        if (!existingStudent) {
            return NextResponse.json(
                { error: "Student record not found." },
                { status: 404 }
            );
        }

        const updatedStudent = await prisma.student.update({
            where: {
                institutionId_id: {
                    institutionId: membership.institutionId,
                    id: studentId,
                },
            },
            data: {
                status: validation.data.status,
            },
        });

        return NextResponse.json({
            message: "Student status updated successfully.",
            student: updatedStudent,
        });
    } catch (error) {
        console.error("Update student status error:", error);

        return NextResponse.json(
            { error: "An unexpected error occurred while updating student status." },
            { status: 500 }
        );
    }
}
