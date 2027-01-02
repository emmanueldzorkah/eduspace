import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
    params: Promise<{
        slug: string;
        applicationId: string;
    }>;
}

const allowedTransitions: Record<string, string[]> = {
    SUBMITTED: ["UNDER_REVIEW", "WITHDRAWN"],
    UNDER_REVIEW: [
        "SHORTLISTED",
        "WAITLISTED",
        "OFFERED",
        "REJECTED",
        "WITHDRAWN",
    ],
    SHORTLISTED: [
        "WAITLISTED",
        "OFFERED",
        "REJECTED",
        "WITHDRAWN",
    ],
    WAITLISTED: [
        "OFFERED",
        "REJECTED",
        "WITHDRAWN",
    ],
    OFFERED: ["ACCEPTED", "DECLINED"],
    ACCEPTED: [],
    DECLINED: [],
    REJECTED: [],
    WITHDRAWN: [],
};

const validStatuses = Object.keys(allowedTransitions);

export async function GET(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        const { slug, applicationId } = await params;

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

        if (!membership || membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { message: "Institution access denied." },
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
                { message: "You do not have permission to view application history." },
                { status: 403 }
            );
        }

        const application = await prisma.admissionApplication.findFirst({
            where: {
                id: applicationId,
                institutionId: membership.institutionId,
            },
            select: {
                id: true,
            },
        });

        if (!application) {
            return NextResponse.json(
                { message: "Application not found." },
                { status: 404 }
            );
        }

        const history =
            await prisma.admissionApplicationStatusHistory.findMany({
                where: {
                    institutionId: membership.institutionId,
                    applicationId: application.id,
                },
                include: {
                    changedBy: {
                        select: {
                            firstName: true,
                            lastName: true,
                        },
                    },
                },
                orderBy: {
                    createdAt: "desc",
                },
            });

        return NextResponse.json({ history });
    } catch (error) {
        console.error("Fetch application history error:", error);

        return NextResponse.json(
            { message: "Failed to retrieve application history." },
            { status: 500 }
        );
    }
}

export async function PATCH(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        const { slug, applicationId } = await params;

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
                { message: "You do not have permission to update applications." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const newStatus = body.status;

        if (
            typeof newStatus !== "string" ||
            !validStatuses.includes(newStatus)
        ) {
            return NextResponse.json(
                { message: "Invalid application status." },
                { status: 400 }
            );
        }

        const application = await prisma.admissionApplication.findFirst({
            where: {
                id: applicationId,
                institutionId: membership.institutionId,
            },
            select: {
                id: true,
                applicationNumber: true,
                status: true,
                programmeId: true,
            },
        });

        if (!application) {
            return NextResponse.json(
                { message: "Application not found." },
                { status: 404 }
            );
        }

        const permittedStatuses =
            allowedTransitions[application.status] || [];

        if (!permittedStatuses.includes(newStatus)) {
            return NextResponse.json(
                {
                    message: `An application with status ${application.status.replaceAll("_", " ")} cannot be changed to ${newStatus.replaceAll("_", " ")}.`,
                },
                { status: 400 }
            );
        }

        if (newStatus === "ACCEPTED") {
            const requiredDocuments =
                await prisma.programmeAdmissionRequirement.findMany({
                    where: {
                        institutionId: membership.institutionId,
                        programmeId: application.programmeId,
                        isActive: true,
                        isRequired: true,
                        type: {
                            in: ["FILE", "MULTIPLE_FILES"],
                        },
                    },
                    select: {
                        id: true,
                        name: true,
                    },
                });

            if (requiredDocuments.length > 0) {
                const documentResponses =
                    await prisma.applicationRequirementResponse.findMany({
                        where: {
                            institutionId: membership.institutionId,
                            applicationId: application.id,
                            requirementId: {
                                in: requiredDocuments.map((item) => item.id),
                            },
                        },
                        select: {
                            requirementId: true,
                            reviewStatus: true,
                            value: true,
                        },
                    });

                const unapprovedDocuments = requiredDocuments.filter(
                    (document) => {
                        const response = documentResponses.find(
                            (item) => item.requirementId === document.id
                        );

                        return (
                            !response ||
                            !response.value ||
                            response.reviewStatus !== "APPROVED"
                        );
                    }
                );

                if (unapprovedDocuments.length > 0) {
                    return NextResponse.json(
                        {
                            message:
                                "This application cannot be accepted because some required documents have not been approved.",
                            pendingDocuments: unapprovedDocuments.map(
                                (document) => document.name
                            ),
                        },
                        { status: 400 }
                    );
                }
            }
        }

        const updatedApplication = await prisma.$transaction(
            async (tx) => {
                const updated = await tx.admissionApplication.update({
                    where: {
                        id: application.id,
                    },
                    data: {
                        status: newStatus as never,
                    },
                    select: {
                        id: true,
                        applicationNumber: true,
                        status: true,
                        updatedAt: true,
                    },
                });

                await tx.admissionApplicationStatusHistory.create({
                    data: {
                        institutionId: membership.institutionId,
                        applicationId: application.id,
                        changedByUserId: session.user.id,
                        previousStatus: application.status as never,
                        newStatus: newStatus as never,
                    },
                });

                return updated;
            }
        );

        return NextResponse.json({
            message: "Application status updated successfully.",
            application: updatedApplication,
        });
    } catch (error) {
        console.error("Update application status error:", error);

        return NextResponse.json(
            { message: "Failed to update application status." },
            { status: 500 }
        );
    }
}