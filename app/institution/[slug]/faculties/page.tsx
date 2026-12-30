
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import FacultyManagement from "../components/faculty-management";

export const instant = false;

interface FacultiesPageProps {
    params: Promise<{ slug: string }>;
}

export default async function FacultiesPage({
    params,
}: FacultiesPageProps) {
    const { slug } = await params;
    const session = await getCurrentUser();

    if (!session) redirect("/login");

    const membership = session.user.memberships.find(
        (item) => item.institution.slug === slug
    );

    if (!membership) notFound();

    if (membership.institution.status !== "ACTIVE") {
        redirect("/dashboard");
    }

    const [faculties, campuses] = await Promise.all([
        prisma.faculty.findMany({
            where: {
                institutionId: membership.institutionId,
            },
            include: {
                campus: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                    },
                },
                _count: {
                    select: {
                        departments: true,
                    },
                },
            },
            orderBy: {
                name: "asc",
            },
        }),

        prisma.campus.findMany({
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
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-[#101D3A]">
                    Faculty Management
                </h1>
                <p className="mt-2 text-sm text-gray-500">
                    Manage your institution's faculties and their campus assignments.
                </p>
            </div>

            <FacultyManagement
                slug={slug}
                initialFaculties={faculties}
                campuses={campuses}
                canManage={membership.role === "INSTITUTION_ADMIN"}
            />
        </div>
    );
}
