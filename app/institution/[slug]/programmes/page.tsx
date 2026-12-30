import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ProgrammeManagement from "../components/programme-management";

export const instant = false;

interface ProgrammesPageProps {
    params: Promise<{ slug: string }>;
}

export default async function ProgrammesPage({
    params,
}: ProgrammesPageProps) {
    const { slug } = await params;

    const session = await getCurrentUser();

    if (!session) {
        redirect("/login");
    }

    const membership = session.user.memberships.find(
        (item) => item.institution.slug === slug
    );

    if (!membership) {
        notFound();
    }

    if (membership.institution.status !== "ACTIVE") {
        redirect("/dashboard");
    }

    const [programmes, departments] = await Promise.all([
        prisma.programme.findMany({
            where: {
                institutionId: membership.institutionId,
            },
            include: {
                department: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        faculty: {
                            select: {
                                id: true,
                                name: true,
                                code: true,
                            },
                        },
                    },
                },
            },
            orderBy: {
                name: "asc",
            },
        }),

        prisma.department.findMany({
            where: {
                institutionId: membership.institutionId,
            },
            select: {
                id: true,
                name: true,
                code: true,
                faculty: {
                    select: {
                        name: true,
                        code: true,
                    },
                },
            },
            orderBy: {
                name: "asc",
            },
        }),
    ]);

    return (
        <ProgrammeManagement
            slug={slug}
            initialProgrammes={programmes}
            departments={departments}
            canManage={membership.role === "INSTITUTION_ADMIN"}
        />
    );
}
