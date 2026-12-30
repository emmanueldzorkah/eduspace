import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export const instant = false;

interface InstitutionPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function InstitutionPage({
  params,
}: InstitutionPageProps) {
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
    <main className="min-h-screen bg-gray-50">
      <header className="border-b bg-white px-8 py-5">
        <div className="mx-auto max-w-7xl">
          <Link
            href="/dashboard"
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            ← Back to Dashboard
          </Link>

          <h1 className="mt-4 text-2xl font-bold text-[#101D3A]">
            {membership.institution.name}
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Institution Workspace
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-8 py-10">
        <div className="rounded-xl border bg-white p-6">
          <h2 className="text-lg font-semibold text-[#101D3A]">
            Welcome, {session.user.firstName}
          </h2>

          <p className="mt-2 text-sm text-gray-600">
            You are accessing the workspace for{" "}
            {membership.institution.name}.
          </p>

          <div className="mt-5 rounded-lg bg-blue-50 p-4">
            <p className="text-sm font-medium text-blue-900">
              Your Institution Role
            </p>

            <p className="mt-1 text-sm text-blue-700">
              {membership.role.replaceAll("_", " ")}
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            "Academics",
            "Students",
            "Staff",
            "Admissions",
            "Finance",
            "Administration",
          ].map((module) => (
            <div
              key={module}
              className="rounded-xl border bg-white p-6"
            >
              <h3 className="font-semibold text-[#101D3A]">
                {module}
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                This module will be configured for your institution.
              </p>

              <span className="mt-4 inline-block text-xs font-medium text-blue-600">
                Coming soon
              </span>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
