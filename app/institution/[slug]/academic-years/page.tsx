
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import AcademicYearManagement from "../components/academic-year-management";

export const instant = false;

interface PageProps {
    params: Promise<{ slug: string }>;
}

export default async function AcademicYearsPage({ params }: PageProps) {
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

    const [academicYears, calendarType] = await Promise.all([
        prisma.academicYear.findMany({
            where: {
                institutionId: membership.institutionId,
            },
            include: {
                periods: {
                    orderBy: {
                        sequence: "asc",
                    },
                },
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
        <AcademicYearManagement
            slug={slug}
            initialAcademicYears={academicYears}
            calendarType={calendarType?.calendarType ?? "SEMESTER"}
            canManage={membership.role === "INSTITUTION_ADMIN"}
        />
    );
}
