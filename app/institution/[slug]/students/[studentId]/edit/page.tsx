
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import StudentEditForm from "../../../components/student-edit-form";

export const instant = false;

interface StudentEditPageProps {
    params: Promise<{
        slug: string;
        studentId: string;
    }>;
}

export default async function StudentEditPage({
    params,
}: StudentEditPageProps) {
    const { slug, studentId } = await params;

    const session = await getCurrentUser();

    if (!session) {
        redirect("/login");
    }

    const membership = session.user.memberships.find(
        (item) => item.institution.slug === slug
    );

    if (!membership || membership.institution.status !== "ACTIVE") {
        notFound();
    }

    if (membership.role !== "INSTITUTION_ADMIN") {
        redirect(`/institution/${slug}`);
    }

    const [student, programmes] = await Promise.all([
        prisma.student.findFirst({
            where: {
                id: studentId,
                institutionId: membership.institutionId,
            },
            select: {
                id: true,
                studentNumber: true,
                programmeId: true,
                admissionDate: true,
                currentLevel: true,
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

    if (!student) {
        notFound();
    }

    return (
        <StudentEditForm
            slug={slug}
            student={{
                ...student,
                admissionDate: student.admissionDate.toISOString(),
            }}
            programmes={programmes}
        />
    );
}
