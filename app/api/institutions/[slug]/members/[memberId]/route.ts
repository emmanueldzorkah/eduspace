
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const updateMemberSchema = z.object({
    role: z.enum([
        "INSTITUTION_ADMIN",
        "REGISTRAR",
        "DEAN",
        "HOD",
        "LECTURER",
        "FINANCE_OFFICER",
        "ADMISSIONS_OFFICER",
        "LIBRARIAN",
        "STUDENT",
        "STAFF",
    ]).optional(),
    status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
}).refine(
    (data) => data.role !== undefined || data.status !== undefined,
    { message: "Provide a role or membership status to update." }
);

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string; memberId: string }> }
) {
    try {
        const { slug, memberId } = await params;

        const currentUser = await getCurrentUser();

        if (!currentUser) {
            return NextResponse.json(
                { message: "Authentication required." },
                { status: 401 }
            );
        }

        const institution = await prisma.institution.findUnique({
            where: { slug },
            select: { id: true, status: true },
        });

        if (!institution || institution.status !== "ACTIVE") {
            return NextResponse.json(
                { message: "Institution not found or inactive." },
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
                { message: "You are not authorised to manage members." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = updateMemberSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    message: "Invalid member update.",
                    errors: validation.error.flatten(),
                },
                { status: 400 }
            );
        }

        const { role, status } = validation.data;

        const member = await prisma.membership.findFirst({
            where: {
                id: memberId,
                institutionId: institution.id,
            },
            select: {
                id: true,
                userId: true,
                role: true,
                status: true,
            },
        });

        if (!member) {
            return NextResponse.json(
                { message: "Institution member not found." },
                { status: 404 }
            );
        }

        // Prevent an administrator from removing their own admin access.
        if (
            member.userId === currentUser.user.id &&
            (role !== undefined && role !== "INSTITUTION_ADMIN" ||
                status === "SUSPENDED")
        ) {
            return NextResponse.json(
                { message: "You cannot remove or suspend your own administrator access." },
                { status: 400 }
            );
        }

        const removingAdminAccess =
            member.role === "INSTITUTION_ADMIN" &&
            (role !== undefined && role !== "INSTITUTION_ADMIN" ||
                status === "SUSPENDED") &&
            member.status === "ACTIVE";

        if (removingAdminAccess) {
            const otherActiveAdmins = await prisma.membership.count({
                where: {
                    institutionId: institution.id,
                    role: "INSTITUTION_ADMIN",
                    status: "ACTIVE",
                    id: { not: member.id },
                },
            });

            if (otherActiveAdmins === 0) {
                return NextResponse.json(
                    { message: "The institution must have at least one active administrator." },
                    { status: 400 }
                );
            }
        }

        const updatedMember = await prisma.membership.update({
            where: { id: member.id },
            data: {
                ...(role !== undefined ? { role } : {}),
                ...(status !== undefined ? { status } : {}),
            },
            select: {
                id: true,
                role: true,
                status: true,
                updatedAt: true,
            },
        });

        return NextResponse.json({
            message: "Member updated successfully.",
            member: updatedMember,
        });
    } catch (error) {
        console.error("Update institution member error:", error);

        return NextResponse.json(
            { message: "Unable to update institution member." },
            { status: 500 }
        );
    }
}
