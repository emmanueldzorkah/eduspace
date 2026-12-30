
import { redirect, notFound } from "next/navigation";
import { Settings, Building2, Globe, CalendarDays } from "lucide-react";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import InstitutionProfileForm from "@/app/components/institution-profile-form";

export const instant = false;

interface InstitutionSettingsPageProps {
    params: Promise<{ slug: string }>;
}

export default async function InstitutionSettingsPage({
    params,
}: InstitutionSettingsPageProps) {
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

    const institution = await prisma.institution.findUnique({
        where: {
            id: membership.institutionId,
        },
        select: {
            name: true,
            email: true,
            phone: true,
            website: true,
            address: true,
        },
    });

    if (!institution) {
        notFound();
    }

    const canEdit = membership.role === "INSTITUTION_ADMIN";

    return (
        <div className="space-y-8">
            <div>
                <div className="flex items-center gap-3">
                    <Settings className="h-7 w-7 text-blue-600" />
                    <h2 className="text-2xl font-bold text-[#101D3A]">
                        Institution Settings
                    </h2>
                </div>

                <p className="mt-2 text-sm text-gray-500">
                    Manage your institution's profile and general configuration.
                </p>
            </div>

            <div className="rounded-xl border bg-white p-6">
                <div className="flex items-center gap-3">
                    <Building2 className="h-6 w-6 text-blue-600" />
                    <h3 className="font-semibold text-[#101D3A]">
                        Institution Profile
                    </h3>
                </div>

                <p className="mt-2 text-sm text-gray-500">
                    Update your institution's official name and contact information.
                </p>

                <div className="mt-6">
                    {canEdit ? (
                        <InstitutionProfileForm
                            slug={slug}
                            institution={institution}
                        />
                    ) : (
                        <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
                            Only an institution administrator can edit these details.
                        </p>
                    )}
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-xl border bg-white p-6">
                    <div className="flex items-center gap-3">
                        <Globe className="h-6 w-6 text-blue-600" />
                        <h3 className="font-semibold text-[#101D3A]">
                            Regional Settings
                        </h3>
                    </div>

                    <p className="mt-3 text-sm text-gray-500">
                        Configure country, currency, timezone and regional preferences.
                    </p>
                </div>

                <div className="rounded-xl border bg-white p-6">
                    <div className="flex items-center gap-3">
                        <CalendarDays className="h-6 w-6 text-blue-600" />
                        <h3 className="font-semibold text-[#101D3A]">
                            Academic Configuration
                        </h3>
                    </div>

                    <p className="mt-3 text-sm text-gray-500">
                        Configure academic calendars, semesters, trimesters
                        and academic year preferences.
                    </p>
                </div>
            </div>
        </div>
    );
}
