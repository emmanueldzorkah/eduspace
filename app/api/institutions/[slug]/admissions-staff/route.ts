import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
    params: Promise<{ slug: string }>;
}

export async function GET(
    _request: Request,
    { params }: RouteParams
) {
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

    if (!membership || membership.institution.status !== "ACTIVE") {
        return NextResponse.json(
            { message: "Access denied." },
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
            { message: "Access denied." },
            { status: 403 }
        );
    }


    console.log("Current institution:", membership.institutionId);
    console.log("Current user:", session.user.id);
    console.log("Current user email:", session.user.email);
    console.log("Current user status:", session.user.status);
    console.log("Current user memberships:", session.user.memberships);
    const staff = await prisma.membership.findMany({
        where: {
            institutionId: membership.institutionId,
            status: "ACTIVE",
            role: {
                in: [
                    "INSTITUTION_ADMIN",
                    "REGISTRAR",
                    "ADMISSIONS_OFFICER",
                ],
            },
            user: {
                status: "ACTIVE",
            },
        },
        select: {
            user: {
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                },
            },
            role: true,
        },
        orderBy: {
            user: {
                firstName: "asc",
            },
        },
    });

    return NextResponse.json({
        staff: staff.map((item) => ({
            ...item.user,
            role: item.role,
        })),
    });
}