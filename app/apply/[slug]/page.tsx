import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Image from "next/image";
import PublicAdmissionApplicationForm from "./application-form";
import { connection } from "next/server";

export const instant = false;

interface PageProps {
    params: Promise<{ slug: string }>;
}

export default async function PublicAdmissionPage({ params }: PageProps) {
    const { slug } = await params;

    await connection();

    const now = new Date();

    const institution = await prisma.institution.findFirst({
        where: {
            slug,
            status: "ACTIVE",
        },
        select: {
            id: true,
            name: true,
            logoUrl: true,
            email: true,
            phone: true,
            website: true,
        },
    });

    if (!institution) {
        notFound();
    }

    const cycles = await prisma.admissionCycle.findMany({
        where: {
            institutionId: institution.id,
            status: "OPEN",
            startDate: { lte: now },
            endDate: { gte: now },
        },
        select: {
            id: true,
            name: true,
            description: true,
            startDate: true,
            endDate: true,
            academicYear: {
                select: { name: true },
            },
        },
        orderBy: { startDate: "asc" },
    });

    const programmes = await prisma.programme.findMany({
        where: {
            institutionId: institution.id,
            status: "ACTIVE",
        },
        select: {
            id: true,
            name: true,
            code: true,
            qualification: true,
            duration: true,
            studyMode: true,
        },
        orderBy: { name: "asc" },
    });

    return (
        <main className="min-h-screen bg-gray-50">
            <header className="border-b border-gray-200 bg-white">
                <div className="mx-auto flex max-w-5xl items-center gap-4 px-6 py-5">
                    {institution.logoUrl && (
                        <Image
                            src={institution.logoUrl}
                            alt={`${institution.name} logo`}
                            width={56}
                            height={56}
                            className="h-14 w-14 rounded-lg object-contain"
                            unoptimized
                        />
                    )}

                    <div>
                        <h1 className="text-xl font-bold text-[#101D3A]">
                            {institution.name}
                        </h1>
                        <p className="text-sm text-gray-500">
                            Online Admissions Portal
                        </p>
                    </div>
                </div>
            </header>

            <div className="mx-auto max-w-5xl px-6 py-12">
                <div className="mb-10">
                    <h2 className="text-3xl font-bold text-[#101D3A]">
                        Apply for Admission
                    </h2>
                    <p className="mt-3 max-w-2xl text-gray-600">
                        Welcome to the online admissions portal of{" "}
                        {institution.name}. Explore the available admission
                        opportunities and programmes.
                    </p>
                </div>

                <section className="mb-10">
                    <h3 className="mb-4 text-xl font-semibold text-gray-900">
                        Open Admission Cycles
                    </h3>

                    {cycles.length === 0 ? (
                        <div className="rounded-xl border border-gray-200 bg-white p-6 text-gray-600">
                            There are currently no open admission cycles.
                            Please check again later.
                        </div>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                            {cycles.map((cycle) => (
                                <div
                                    key={cycle.id}
                                    className="rounded-xl border border-gray-200 bg-white p-6"
                                >
                                    <h4 className="font-semibold text-[#101D3A]">
                                        {cycle.name}
                                    </h4>

                                    <p className="mt-1 text-sm text-blue-600">
                                        {cycle.academicYear.name}
                                    </p>

                                    {cycle.description && (
                                        <p className="mt-3 text-sm text-gray-600">
                                            {cycle.description}
                                        </p>
                                    )}

                                    <p className="mt-4 text-sm text-gray-500">
                                        Closes:{" "}
                                        {cycle.endDate.toLocaleDateString()}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section>
                    <h3 className="mb-4 text-xl font-semibold text-gray-900">
                        Available Programmes
                    </h3>

                    {programmes.length === 0 ? (
                        <div className="rounded-xl border border-gray-200 bg-white p-6 text-gray-600">
                            No programmes are currently available.
                        </div>
                    ) : (
                        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                            {programmes.map((programme) => (
                                <div
                                    key={programme.id}
                                    className="border-b border-gray-100 p-5 last:border-b-0"
                                >
                                    <h4 className="font-semibold text-gray-900">
                                        {programme.name}
                                    </h4>
                                    <p className="mt-1 text-sm text-gray-500">
                                        {programme.code} · {programme.qualification}
                                    </p>
                                    <p className="mt-1 text-sm text-gray-500">
                                        {programme.duration} · {programme.studyMode}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
                <section className="mt-10">
                    <PublicAdmissionApplicationForm
                        slug={slug}
                        cycles={cycles.map((cycle) => ({
                            id: cycle.id,
                            name: cycle.name,
                            academicYear: cycle.academicYear,
                        }))}
                        programmes={programmes}
                    />
                </section>
            </div>
        </main>
    );
}