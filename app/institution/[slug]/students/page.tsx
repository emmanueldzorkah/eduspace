
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import StudentsManagement from "../components/students-management";

export const instant = false;

interface StudentsPageProps {
    params: Promise<{ slug: string }>;
}

export default async function StudentsPage({
    params,
}: StudentsPageProps) {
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

    if (membership.role !== "INSTITUTION_ADMIN") {
        redirect(`/institution/${slug}`);
    }

    const [students, programmes] = await Promise.all([
        prisma.student.findMany({
            where: {
                institutionId: membership.institutionId,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        otherNames: true,
                        email: true,
                        phone: true,
                    },
                },
                programme: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        qualification: true,
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        }),

        prisma.programme.findMany({
            where: {
                institutionId: membership.institutionId,
                status: "ACTIVE",
            },
            select: {
                id: true,
                name: true,
                code: true,
                qualification: true,
            },
            orderBy: {
                name: "asc",
            },
        }),
    ]);

    return (
        <StudentsManagement
            slug={slug}
            initialStudents={students}
            programmes={programmes}
            canManage={membership.role === "INSTITUTION_ADMIN"}
        />
    );
}
