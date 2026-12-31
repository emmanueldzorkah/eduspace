
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import CurriculumManagement from "@/app/institution/[slug]/components/curriculum-management";

export const instant = false;

interface PageProps {
    params: Promise<{
        slug: string;
        programmeId: string;
    }>;
}

export default async function ProgrammeCurriculumPage({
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

    const [programme, institution] = await Promise.all([
        prisma.programme.findFirst({
            where: {
                id: programmeId,
                institutionId: membership.institutionId,
            },
            include: {
                department: {
                    select: {
                        name: true,
                    },
                },
            },
        }),

        prisma.institution.findUnique({
            where: {
                id: membership.institutionId,
            },
            select: {
                name: true,
                calendarType: true,
            },
        }),
    ]);

    if (!programme || !institution) {
        notFound();
    }

    return (
        <div className="space-y-6">
            <Link
                href={`/institution/${slug}/programmes`}
                className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600"
            >
                <ArrowLeft size={16} />
                Back to Programmes
            </Link>

            <div className="rounded-xl border border-gray-200 bg-white p-6">
                <div className="flex items-start gap-4">
                    <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                        <GraduationCap size={28} />
                    </div>

                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">
                            {programme.name}
                        </h1>

                        <p className="mt-1 text-sm text-gray-500">
                            {programme.code} · {programme.qualification}
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                            Department: {programme.department.name}
                        </p>
                    </div>
                </div>
            </div>

            <CurriculumManagement
                slug={slug}
                programmeId={programme.id}
                calendarType={institution.calendarType}
                canManage={membership.role === "INSTITUTION_ADMIN"}
                institutionName={institution.name}
                programmeName={programme.name}
            />
        </div>
    );
}
