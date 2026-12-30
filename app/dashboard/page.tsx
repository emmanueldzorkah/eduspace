import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import LogoutButton from "@/app/components/logout-button";

function DashboardFallback() {
    return (
        <main className="min-h-screen bg-gray-50 p-8">
            <div className="mx-auto max-w-5xl">
                <h1 className="text-3xl font-bold text-[#101D3A]">
                    EduSpace Dashboard
                </h1>
                <p className="mt-2 text-gray-600">Loading your dashboard...</p>
                <div className="mt-10 h-40 animate-pulse rounded-xl border bg-white" />
            </div>
        </main>
    );
}

export default function DashboardPage() {
    return (
        <Suspense fallback={<DashboardFallback />}>
            <DashboardContent />
        </Suspense>
    );
}

async function DashboardContent() {
    const session = await getCurrentUser();

    if (!session) {
        redirect("/login");
    }

    const user = session.user;

    const activeInstitutions = user.memberships.filter(
        (membership) => membership.institution.status === "ACTIVE"
    );

    const pendingInstitutions = user.memberships.filter(
        (membership) => membership.institution.status === "PENDING"
    );

    return (
        <main className="min-h-screen bg-gray-50 p-8">
            <div className="mx-auto max-w-5xl">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-[#101D3A]">
                            EduSpace Dashboard
                        </h1>

                        <p className="mt-2 text-gray-600">
                            Welcome, {user.firstName} {user.lastName}.
                        </p>
                    </div>

                    <LogoutButton />
            
                </div>

                <div className="mt-10 rounded-xl border bg-white p-6">
                    <h2 className="text-lg font-semibold text-[#101D3A]">
                        Your Institutions
                    </h2>

                    {activeInstitutions.length === 0 &&
                        pendingInstitutions.length === 0 && (
                            <p className="mt-4 text-sm text-gray-600">
                                You currently have no accessible institution workspaces.
                            </p>
                        )}

                    {pendingInstitutions.map((membership) => (
                        <div
                            key={membership.id}
                            className="mt-4 rounded-lg bg-amber-50 p-4"
                        >
                            <h3 className="font-semibold text-gray-800">
                                {membership.institution.name}
                            </h3>
                            <p className="mt-1 text-sm text-amber-700">
                                Your institution registration is awaiting approval.
                            </p>
                        </div>
                    ))}

                    {activeInstitutions.map((membership) => (
                        <div
                            key={membership.id}
                            className="mt-4 rounded-lg border p-4"
                        >
                            <h3 className="font-semibold text-gray-800">
                                {membership.institution.name}
                            </h3>
                            <p className="mt-1 text-sm text-gray-600">
                                Role: {membership.role.replaceAll("_", " ")}
                            </p>
                            <Link
                                href={`/institution/${membership.institution.slug}`}
                                className="mt-3 inline-block text-sm font-semibold text-blue-600 hover:underline"
                            >
                                Open institution
                            </Link>
                        </div>
                    ))}
                </div>
            </div>
        </main>
    );
}