
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteContext {
    params: Promise<{ slug: string }>;
}

const lookupSchema = z.string().trim().email().max(254);

export async function GET(
    request: NextRequest,
    { params }: RouteContext
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json(
                { error: "Unauthorized." },
                { status: 401 }
            );
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership) {
            return NextResponse.json(
                { error: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "This institution is not active." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { error: "You do not have permission to look up student accounts." },
                { status: 403 }
            );
        }

        const validation = lookupSchema.safeParse(
            request.nextUrl.searchParams.get("email")
        );

        if (!validation.success) {
            return NextResponse.json(
                { error: "Enter a valid email address." },
                { status: 400 }
            );
        }

        const email = validation.data.toLowerCase();

        const user = await prisma.user.findUnique({
            where: { email },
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
        });

        if (!user) {
            return NextResponse.json(
                { error: "No EduSpace account was found with this email address." },
                { status: 404 }
            );
        }

        if (user.status !== "ACTIVE" || !user.emailVerified) {
            return NextResponse.json(
                { error: "This account must be active and email-verified before student registration." },
                { status: 400 }
            );
        }

        const existingMembership = await prisma.membership.findFirst({
            where: {
                institutionId: membership.institutionId,
                userId: user.id,
            },
        });

        if (
            existingMembership &&
            existingMembership.role !== "STUDENT"
        ) {
            return NextResponse.json(
                { error: "This user already has another role in the institution." },
                { status: 409 }
            );
        }

        if (
            existingMembership &&
            existingMembership.status !== "ACTIVE"
        ) {
            return NextResponse.json(
                { error: "This user's institution membership is not active." },
                { status: 409 }
            );
        }

        const existingStudent = await prisma.student.findFirst({
            where: {
                institutionId: membership.institutionId,
                userId: user.id,
            },
        });

        if (existingStudent) {
            return NextResponse.json(
                { error: "This user is already registered as a student." },
                { status: 409 }
            );
        }

        return NextResponse.json({
            eligible: true,
            user,
            message: "User is eligible for student registration.",
        });
    } catch (error) {
        console.error("GET student lookup error:", error);

        return NextResponse.json(
            { error: "Unable to look up user account." },
            { status: 500 }
        );
    }
}
