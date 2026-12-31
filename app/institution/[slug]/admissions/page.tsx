
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import AdmissionCyclesManagement from "../components/admission-cycles-management";

export const instant = false;

interface PageProps {
    params: Promise<{ slug: string }>;
}

export default async function AdmissionsPage({ params }: PageProps) {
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

    const academicYears = await prisma.academicYear.findMany({
        where: {
            institutionId: membership.institutionId,
        },
        select: {
            id: true,
            name: true,
            status: true,
            startDate: true,
            endDate: true,
        },
        orderBy: {
            startDate: "desc",
        },
    });

    return (
        <AdmissionCyclesManagement
            slug={slug}
            academicYears={academicYears.map((year) => ({
                ...year,
                startDate: year.startDate.toISOString(),
                endDate: year.endDate.toISOString(),
            }))}
            canManage={membership.role === "INSTITUTION_ADMIN"}
        />
    );
}
