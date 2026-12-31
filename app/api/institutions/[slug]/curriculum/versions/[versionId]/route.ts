
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
    params: Promise<{
        slug: string;
        versionId: string;
    }>;
}

export async function GET(
    request: Request,
    { params }: RouteParams
) {
    const { slug, versionId } = await params;

    const session = await getCurrentUser();

    if (!session) {
        return NextResponse.json(
            { error: "Unauthorized" },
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
            { error: "Institution is not active." },
            { status: 403 }
        );
    }

    const version = await prisma.curriculumVersion.findFirst({
        where: {
            id: versionId,
            institutionId: membership.institutionId,
        },
        include: {
            programme: {
                select: {
                    id: true,
                    name: true,
                    code: true,
                    qualification: true,
                    duration: true,
                },
            },
            courses: {
                orderBy: [
                    { level: "asc" },
                    { periodSequence: "asc" },
                    { courseCode: "asc" },
                ],
            },
        },
    });

    if (!version) {
        return NextResponse.json(
            { error: "Curriculum version not found." },
            { status: 404 }
        );
    }

    return NextResponse.json({ version });
}
