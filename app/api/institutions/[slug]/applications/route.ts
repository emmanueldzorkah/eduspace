import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
    params: Promise<{ slug: string }>;
}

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

        if (!membership) {
            return NextResponse.json(
                { message: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { message: "This institution is not active." },
                { status: 403 }
            );
        }

        const allowedRoles = [
            "INSTITUTION_ADMIN",
            "REGISTRAR",
            "ADMISSIONS_OFFICER",
        ];

        if (!allowedRoles.includes(membership.role)) {
            return NextResponse.json(
                { message: "You do not have permission to view applications." },
                { status: 403 }
            );
        }

        const searchParams = request.nextUrl.searchParams;

        const page = Math.max(
            1,
            Number(searchParams.get("page")) || 1
        );

        const limit = Math.min(
            100,
            Math.max(1, Number(searchParams.get("limit")) || 20)
        );

        const skip = (page - 1) * limit;

        const institutionId = membership.institutionId;

        const [applications, total] = await Promise.all([
            prisma.admissionApplication.findMany({
                where: {
                    institutionId,
                },
                include: {
                    programme: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                            qualification: true,
                        },
                    },
                    admissionCycle: {
                        select: {
                            id: true,
                            name: true,
                            startDate: true,
                            endDate: true,
                            status: true,
                        },
                    },
                    student: {
                        select: {
                            id: true,
                            studentNumber: true,
                            status: true,
                        },
                    },
                    requirementResponses: {
                        orderBy: {
                            createdAt: "asc",
                        },
                        select: {
                            id: true,
                            requirementName: true,
                            requirementType: true,
                            value: true,
                            reviewStatus: true,
                            reviewComment: true,
                            requirement: {
                                select: {
                                    isRequired: true,
                                },
                            },
                        },
                    },
                },
                orderBy: {
                    createdAt: "desc",
                },
                skip,
                take: limit,
            }),

            prisma.admissionApplication.count({
                where: {
                    institutionId,
                },
            }),
        ]);

        return NextResponse.json({
            applications,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error("Fetch applications error:", error);

        return NextResponse.json(
            { message: "Failed to retrieve applications." },
            { status: 500 }
        );
    }
}