import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const conversionSchema = z.object({
    studentNumber: z.string().trim().min(2).max(50)
        .transform((value) => value.toUpperCase()),
});

interface RouteParams {
    params: Promise<{
        slug: string;
        applicationId: string;
    }>;
}

export async function POST(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        const { slug, applicationId } = await params;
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
                { error: "You are not authorised to convert applications." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = conversionSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { error: "Please provide a valid student number." },
                { status: 400 }
            );
        }

        const institutionId = membership.institutionId;

        const application = await prisma.admissionApplication.findFirst({
            where: {
                id: applicationId,
                institutionId,
            },
            include: {
                student: true,
            },
        });

        if (!application) {
            return NextResponse.json(
                { error: "Admission application not found." },
                { status: 404 }
            );
        }

        if (application.status !== "ACCEPTED") {
            return NextResponse.json(
                { error: "Only accepted applications can be converted." },
                { status: 400 }
            );
        }

        if (application.student) {
            return NextResponse.json(
                { error: "This application has already been converted to a student." },
                { status: 409 }
            );
        }

        const user = await prisma.user.findFirst({
            where: {
                email: application.email,
            },
            select: {
                id: true,
                email: true,
                status: true,
                emailVerified: true,
            },
        });

        if (!user || user.status !== "ACTIVE" || !user.emailVerified) {
            return NextResponse.json(
                {
                    error: "The applicant must have an active, verified EduSpace account before conversion.",
                },
                { status: 400 }
            );
        }

        const existingMembership = await prisma.membership.findUnique({
            where: {
                institutionId_userId: {
                    institutionId,
                    userId: user.id,
                },
            },
        });

        if (
            existingMembership &&
            (existingMembership.role !== "STUDENT" ||
                existingMembership.status !== "ACTIVE")
        ) {
            return NextResponse.json(
                {
                    error: "The applicant already has a non-student or inactive membership in this institution.",
                },
                { status: 409 }
            );
        }

        const existingStudent = await prisma.student.findFirst({
            where: {
                institutionId,
                userId: user.id,
            },
        });

        if (existingStudent) {
            return NextResponse.json(
                { error: "This applicant already has a student record." },
                { status: 409 }
            );
        }

        const student = await prisma.$transaction(async (tx) => {
            if (!existingMembership) {
                await tx.membership.create({
                    data: {
                        institutionId,
                        userId: user.id,
                        role: "STUDENT",
                        status: "ACTIVE",
                    },
                });
            }

            return tx.student.create({
                data: {
                    institutionId,
                    userId: user.id,
                    programmeId: application.programmeId,
                    admissionApplicationId: application.id,
                    studentNumber: validation.data.studentNumber,
                    admissionDate: new Date(),
                    currentLevel: 1,
                    status: "ACTIVE",
                },
                include: {
                    user: {
                        select: {
                            firstName: true,
                            lastName: true,
                            otherNames: true,
                            email: true,
                        },
                    },
                    programme: {
                        select: {
                            name: true,
                            code: true,
                        },
                    },
                },
            });
        });

        return NextResponse.json(
            {
                message: "Admission application successfully converted to a student record.",
                student,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Application conversion error:", error);

        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2002"
        ) {
            return NextResponse.json(
                {
                    error: "This student number or application has already been used.",
                },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { error: "An unexpected error occurred during conversion." },
            { status: 500 }
        );
    }
}