
import { redirect, notFound } from "next/navigation";
import { MapPin, Plus, Building2 } from "lucide-react";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import CampusManagement from "../components/campus-management";

export const instant = false;

interface CampusesPageProps {
    params: Promise<{ slug: string }>;
}

export default async function CampusesPage({
    params,
}: CampusesPageProps) {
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

    const campuses = await prisma.campus.findMany({
        where: {
            institutionId: membership.institutionId,
        },
        orderBy: [
            { isMainCampus: "desc" },
            { name: "asc" },
        ],
        select: {
            id: true,
            name: true,
            code: true,
            address: true,
            isMainCampus: true,
        },
    });

    return (
        <div className="space-y-8">
            <div>
                <div className="flex items-center gap-3">
                    <Building2 className="h-7 w-7 text-blue-600" />
                    <h2 className="text-2xl font-bold text-[#101D3A]">
                        Campus Management
                    </h2>
                </div>

                <p className="mt-2 text-sm text-gray-500">
                    Create and manage the campuses belonging to your institution.
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border bg-white p-5">
                    <p className="text-sm text-gray-500">Total Campuses</p>
                    <p className="mt-2 text-3xl font-bold text-[#101D3A]">
                        {campuses.length}
                    </p>
                </div>

                <div className="rounded-xl border bg-white p-5">
                    <p className="text-sm text-gray-500">Main Campus</p>
                    <p className="mt-2 text-xl font-bold text-[#101D3A]">
                        {campuses.find((campus) => campus.isMainCampus)?.name ?? "Not assigned"}
                    </p>
                </div>
            </div>

            <CampusManagement
                slug={slug}
                initialCampuses={campuses}
                canManage={membership.role === "INSTITUTION_ADMIN"}
            />
        </div>
    );
}
