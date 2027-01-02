
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await params;

        const currentUser = await getCurrentUser();

        if (!currentUser) {
            return NextResponse.json(
                { message: "Authentication required." },
                { status: 401 }
            );
        }

        const institution = await prisma.institution.findUnique({
            where: { slug },
            select: {
                id: true,
                status: true,
            },
        });

        if (!institution || institution.status !== "ACTIVE") {
            return NextResponse.json(
                { message: "Institution not found or inactive." },
                { status: 404 }
            );
        }

        const membership = currentUser.user.memberships.find(
            (item) => item.institutionId === institution.id
        );

        if (!membership || membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { message: "You are not authorised to view institution members." },
                { status: 403 }
            );
        }

        const members = await prisma.membership.findMany({
            where: {
                institutionId: institution.id,
            },
            select: {
                id: true,
                role: true,
                status: true,
                createdAt: true,
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        otherNames: true,
                        email: true,
                        phone: true,
                        status: true,
                        emailVerified: true,
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        });

        return NextResponse.json({
            success: true,
            members,
        });
    } catch (error) {
        console.error("Get institution members error:", error);

        return NextResponse.json(
            { message: "Unable to retrieve institution members." },
            { status: 500 }
        );
    }
}
