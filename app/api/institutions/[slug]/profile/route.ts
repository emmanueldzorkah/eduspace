
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const profileSchema = z.object({
    name: z.string().trim().min(2).max(200),
    email: z.union([z.email(), z.literal("")]),
    phone: z.string().trim().max(30),
    website: z.union([z.url(), z.literal("")]),
    address: z.string().trim().max(500),
});

interface RouteContext {
    params: Promise<{ slug: string }>;
}

export async function PATCH(
    request: NextRequest,
    { params }: RouteContext
) {
    try {
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json(
                { message: "Please sign in." },
                { status: 401 }
            );
        }

        const { slug } = await params;

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (
            !membership ||
            membership.status !== "ACTIVE" ||
            membership.institution.status !== "ACTIVE"
        ) {
            return NextResponse.json(
                { message: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { message: "You are not authorised to update institution details." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = profileSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    message: "Please check the information entered.",
                    errors: validation.error.flatten().fieldErrors,
                },
                { status: 400 }
            );
        }

        const data = validation.data;

        const institution = await prisma.institution.update({
            where: {
                id: membership.institutionId,
            },
            data: {
                name: data.name,
                email: data.email || null,
                phone: data.phone || null,
                website: data.website || null,
                address: data.address || null,
            },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                website: true,
                address: true,
            },
        });

        return NextResponse.json({
            message: "Institution profile updated successfully.",
            institution,
        });
    } catch (error) {
        console.error("Institution profile update error:", error);

        return NextResponse.json(
            { message: "Unable to update institution profile." },
            { status: 500 }
        );
    }
}
