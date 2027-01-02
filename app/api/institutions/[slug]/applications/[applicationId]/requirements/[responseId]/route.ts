import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
    params: Promise<{
        slug: string;
        applicationId: string;
        responseId: string;
    }>;
}

const reviewSchema = z.object({
    reviewStatus: z.enum(["PENDING", "APPROVED", "REJECTED"]),
    reviewComment: z.string().trim().max(2000).nullable().optional(),
});

export async function PATCH(
    request: Request,
    { params }: RouteParams
) {
    try {
        const { slug, applicationId, responseId } = await params;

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
                { message: "You do not have permission to review documents." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = reviewSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    message: "Invalid review information.",
                    errors: validation.error.flatten(),
                },
                { status: 400 }
            );
        }

        const response = await prisma.applicationRequirementResponse.findFirst({
            where: {
                id: responseId,
                institutionId: membership.institutionId,
                applicationId,
                requirementType: {
                    in: ["FILE", "MULTIPLE_FILES"],
                },
                application: {
                    institutionId: membership.institutionId,
                },
            },
            select: {
                id: true,
            },
        });

        if (!response) {
            return NextResponse.json(
                { message: "Uploaded document not found." },
                { status: 404 }
            );
        }

        const updatedResponse =
            await prisma.applicationRequirementResponse.update({
                where: {
                    id: response.id,
                },
                data: {
                    reviewStatus: validation.data.reviewStatus,
                    reviewComment: validation.data.reviewComment ?? null,
                },
                select: {
                    id: true,
                    reviewStatus: true,
                    reviewComment: true,
                },
            });

        return NextResponse.json({
            message: "Document review saved successfully.",
            response: updatedResponse,
        });
    } catch (error) {
        console.error("Document review error:", error);

        return NextResponse.json(
            { message: "An error occurred while reviewing the document." },
            { status: 500 }
        );
    }
}