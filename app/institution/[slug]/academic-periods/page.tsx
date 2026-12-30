
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import AcademicPeriodManagement from "../components/academic-period-management";

export const instant = false;

interface PageProps {
    params: Promise<{ slug: string }>;
}

export default async function AcademicPeriodsPage({ params }: PageProps) {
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

    const [academicPeriods, academicYears, calendarType] = await Promise.all([
        prisma.academicPeriod.findMany({
            where: {
                institutionId: membership.institutionId,
            },
            include: {
                academicYear: {
                    select: {
                        id: true,
                        name: true,
                        startDate: true,
                        endDate: true,
                    },
                },
            },
            orderBy: [
                { academicYear: { startDate: "desc" } },
                { sequence: "asc" },
            ],
        }),

        prisma.academicYear.findMany({
            where: {
                institutionId: membership.institutionId,
            },
            select: {
                id: true,
                name: true,
                startDate: true,
                endDate: true,
            },
            orderBy: {
                startDate: "desc",
            },
        }),

        prisma.institution.findUnique({
            where: {
                id: membership.institutionId,
            },
            select: {
                calendarType: true,
            },
        }),
    ]);

    return (
        <AcademicPeriodManagement
            slug={slug}
            initialAcademicPeriods={academicPeriods}
            academicYears={academicYears}
            calendarType={calendarType?.calendarType ?? "SEMESTER"}
            canManage={membership.role === "INSTITUTION_ADMIN"}
        />
    );
}
