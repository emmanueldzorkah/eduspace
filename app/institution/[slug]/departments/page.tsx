import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DepartmentManagement from "../components/department-management";

export const instant = false;

interface DepartmentsPageProps {
    params: Promise<{ slug: string }>;
}

export default async function DepartmentsPage({
    params,
}: DepartmentsPageProps) {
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

    const [departments, faculties] = await Promise.all([
        prisma.department.findMany({
            where: {
                institutionId: membership.institutionId,
            },
            include: {
                faculty: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                    },
                },
            },
            orderBy: {
                name: "asc",
            },
        }),

        prisma.faculty.findMany({
            where: {
                institutionId: membership.institutionId,
            },
            select: {
                id: true,
                name: true,
                code: true,
            },
            orderBy: {
                name: "asc",
            },
        }),
    ]);

    return (
        <DepartmentManagement
            slug={slug}
            initialDepartments={departments}
            faculties={faculties}
            canManage={membership.role === "INSTITUTION_ADMIN"}
        />
    );
}