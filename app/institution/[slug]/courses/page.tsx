
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import CourseManagement from "../components/course-management";

export const instant = false;

interface CoursesPageProps {
    params: Promise<{ slug: string }>;
}

export default async function CoursesPage({
    params,
}: CoursesPageProps) {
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

    const courses = await prisma.course.findMany({
        where: {
            institutionId: membership.institutionId,
        },
        orderBy: {
            code: "asc",
        },
    });

    return (
        <CourseManagement
            slug={slug}
            initialCourses={courses}
            canManage={membership.role === "INSTITUTION_ADMIN"}
        />
    );
}

