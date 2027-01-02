
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const updateStudentSchema = z.object({
    studentNumber: z.string().trim().min(2).max(50).transform((value) => value.toUpperCase()),
    programmeId: z.string().min(1),
    admissionDate: z.string().min(1).refine((value) => !Number.isNaN(Date.parse(value))),
    currentLevel: z.number().int().min(1).max(20),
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
                { error: "You are not authorised to update student records." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = updateStudentSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    error: "Invalid student information.",
                    details: validation.error.flatten(),
                },
                { status: 400 }
            );
        }

        const data = validation.data;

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

        const programme = await prisma.programme.findFirst({
            where: {
                id: data.programmeId,
                institutionId: membership.institutionId,
                status: "ACTIVE",
            },
        });

        if (!programme) {
            return NextResponse.json(
                { error: "Please select a valid active programme." },
                { status: 400 }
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
                studentNumber: data.studentNumber,
                programmeId: data.programmeId,
                admissionDate: new Date(data.admissionDate),
                currentLevel: data.currentLevel,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        otherNames: true,
                        lastName: true,
                        email: true,
                        phone: true,
                    },
                },
                programme: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        qualification: true,
                    },
                },
            },
        });

        return NextResponse.json({
            message: "Student record updated successfully.",
            student: updatedStudent,
        });
    } catch (error) {
        console.error("Update student error:", error);

        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2002"
        ) {
            return NextResponse.json(
                { error: "That student number is already in use." },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { error: "An unexpected error occurred while updating the student." },
            { status: 500 }
        );
    }
}
