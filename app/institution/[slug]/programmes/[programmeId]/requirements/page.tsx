
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ProgrammeRequirementsManagement from "../../../components/programme-requirements-management";

export const instant = false;

interface PageProps {
    params: Promise<{
        slug: string;
        programmeId: string;
    }>;
}

export default async function ProgrammeRequirementsPage({
    params,
}: PageProps) {
    const { slug, programmeId } = await params;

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

    const programme = await prisma.programme.findFirst({
        where: {
            id: programmeId,
            institutionId: membership.institutionId,
        },
        select: {
            id: true,
            name: true,
            code: true,
            qualification: true,
        },
    });

    if (!programme) {
        notFound();
    }

    return (
        <ProgrammeRequirementsManagement
            slug={slug}
            programmeId={programme.id}
            programmeName={programme.name}
            programmeCode={programme.code}
            qualification={programme.qualification}
            canManage={membership.role === "INSTITUTION_ADMIN"}
        />
    );
}
