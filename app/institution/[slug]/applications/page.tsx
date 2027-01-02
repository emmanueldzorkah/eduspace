import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ApplicationsManagement from "../components/applications-management";

export const instant = false;

interface PageProps {
    params: Promise<{
        slug: string;
    }>;
}

export default async function ApplicationsPage({
    params,
}: PageProps) {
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

    const allowedRoles = [
        "INSTITUTION_ADMIN",
        "REGISTRAR",
        "ADMISSIONS_OFFICER",
    ];

    if (!allowedRoles.includes(membership.role)) {
        redirect(`/institution/${slug}`);
    }

    return (
        <ApplicationsManagement
            slug={slug}
        />
    );
}