
import type { ReactNode } from "react";
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

import InstitutionSidebar from "./components/institution-sidebar";
import InstitutionHeader from "./components/institution-header";

export const instant = false;

interface InstitutionLayoutProps {
    children: ReactNode;
    params: Promise<{ slug: string }>;
}

export default async function InstitutionLayout({
    children,
    params,
}: InstitutionLayoutProps) {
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

    return (
        <div className="flex min-h-screen bg-gray-50">
            <InstitutionSidebar slug={slug} />

            <div className="min-w-0 flex-1">
                <InstitutionHeader
                    institutionName={membership.institution.name}
                    firstName={session.user.firstName}
                    lastName={session.user.lastName}
                    role={membership.role}
                />

                <main className="p-6 md:p-8">
                    {children}
                </main>
            </div>
        </div>
    );
}
