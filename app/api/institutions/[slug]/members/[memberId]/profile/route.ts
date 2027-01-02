
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const profileSchema = z.object({
    firstName: z.string().trim().min(2).max(100),
    lastName: z.string().trim().min(2).max(100),
    otherNames: z.string().trim().max(100).optional().nullable(),
    phone: z.string().trim().max(30).optional().nullable(),
});

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string; memberId: string }> }
) {
    try {
        const currentUser = await getCurrentUser();

        if (!currentUser) {
            return NextResponse.json(
                { error: "Unauthorized." },
                { status: 401 }
            );
        }

        const { slug, memberId } = await params;

        const institution = await prisma.institution.findUnique({
            where: { slug },
            select: { id: true, status: true },
        });

        if (!institution || institution.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "Institution not found or inactive." },
                { status: 404 }
            );
        }

        const adminMembership = currentUser.user.memberships.find(
            (membership) =>
                membership.institutionId === institution.id &&
                membership.role === "INSTITUTION_ADMIN"
        );

        if (!adminMembership) {
            return NextResponse.json(
                { error: "You are not authorised to perform this action." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = profileSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                { error: "Invalid profile information.", details: validation.error.flatten() },
                { status: 400 }
            );
        }

        const membership = await prisma.membership.findFirst({
            where: {
                id: memberId,
                institutionId: institution.id,
            },
            select: { userId: true },
        });

        if (!membership) {
            return NextResponse.json(
                { error: "Member not found." },
                { status: 404 }
            );
        }

        const updatedUser = await prisma.user.update({
            where: { id: membership.userId },
            data: {
                firstName: validation.data.firstName,
                lastName: validation.data.lastName,
                otherNames: validation.data.otherNames || null,
                phone: validation.data.phone || null,
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                otherNames: true,
                phone: true,
            },
        });

        return NextResponse.json({
            message: "Member profile updated successfully.",
            user: updatedUser,
        });
    } catch (error) {
        console.error("Member profile update error:", error);

        return NextResponse.json(
            { error: "An unexpected error occurred." },
            { status: 500 }
        );
    }
}
