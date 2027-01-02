
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import StudentStatusManager from "../../components/student-status-manager";
import {
    ArrowLeft,
    User,
    Mail,
    Phone,
    GraduationCap,
    CalendarDays,
    Hash,
    BookOpen,
    Settings2,
} from "lucide-react";

export const instant = false;

interface StudentProfilePageProps {
    params: Promise<{
        slug: string;
        studentId: string;
    }>;
}

export default async function StudentProfilePage({
    params,
}: StudentProfilePageProps) {
    const { slug, studentId } = await params;

    const session = await getCurrentUser();

    if (!session) {
        redirect("/login");
    }

    const membership = session.user.memberships.find(
        (item) => item.institution.slug === slug
    );

    if (!membership || membership.institution.status !== "ACTIVE") {
        notFound();
    }

    if (membership.role !== "INSTITUTION_ADMIN") {
        redirect(`/institution/${slug}`);
    }

    const student = await prisma.student.findFirst({
        where: {
            id: studentId,
            institutionId: membership.institutionId,
        },
        include: {
            user: {
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    otherNames: true,
                    email: true,
                    phone: true,
                    status: true,
                    emailVerified: true,
                },
            },
            programme: {
                select: {
                    id: true,
                    name: true,
                    code: true,
                    qualification: true,
                    duration: true,
                    studyMode: true,
                },
            },
            admissionApplication: {
                select: {
                    id: true,
                    applicationNumber: true,
                    status: true,
                },
            },
        },
    });

    if (!student) {
        notFound();
    }

    const fullName = [
        student.user.firstName,
        student.user.otherNames || "",
        student.user.lastName,
    ]
        .filter(Boolean)
        .join(" ");

    const formattedDate = (date: Date) =>
        new Intl.DateTimeFormat("en-GB", {
            day: "2-digit",
            month: "long",
            year: "numeric",
        }).format(date);

    const statusStyles: Record<string, string> = {
        ACTIVE: "bg-green-100 text-green-700",
        DEFERRED: "bg-yellow-100 text-yellow-700",
        SUSPENDED: "bg-red-100 text-red-700",
        WITHDRAWN: "bg-gray-100 text-gray-700",
        GRADUATED: "bg-blue-100 text-blue-700",
    };

    return (
        <div className="space-y-6">
            <div>
                <Link
                    href={`/institution/${slug}/students`}
                    className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600"
                >
                    <ArrowLeft size={17} />
                    Back to Students
                </Link>
            </div>

            {/* Profile Header */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                        <User size={38} />
                    </div>

                    <div className="flex-1">
                        <h1 className="text-2xl font-bold text-[#101D3A]">
                            {fullName}
                        </h1>

                        <p className="mt-1 text-sm text-gray-500">
                            Student Number: {student.studentNumber}
                        </p>

                        <div className="mt-3">
                            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[student.status] || "bg-gray-100 text-gray-700"}`}>
                                {student.status.replace("_", " ")}
                            </span>
                        </div>
                    </div>

                    <div>
                        <Link
                            href={`/institution/${slug}/students/${student.id}/edit`}
                            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                        >
                            Edit Student
                        </Link>
                    </div>
                </div>
            </div>

            <StudentStatusManager
                slug={slug}
                studentId={student.id}
                currentStatus={student.status}
            />

            {/* Academic Information */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center gap-3">
                    <GraduationCap className="text-blue-600" size={22} />
                    <h2 className="text-lg font-semibold text-[#101D3A]">
                        Academic Information
                    </h2>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                        <p className="text-xs text-gray-500">Programme</p>
                        <p className="mt-1 font-medium text-gray-800">
                            {student.programme.name}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs text-gray-500">Programme Code</p>
                        <p className="mt-1 font-medium text-gray-800">
                            {student.programme.code}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs text-gray-500">Qualification</p>
                        <p className="mt-1 font-medium text-gray-800">
                            {student.programme.qualification}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs text-gray-500">Current Level</p>
                        <p className="mt-1 font-medium text-gray-800">
                            Level {student.currentLevel}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs text-gray-500">Study Mode</p>
                        <p className="mt-1 font-medium text-gray-800">
                            {student.programme.studyMode}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs text-gray-500">Programme Duration</p>
                        <p className="mt-1 font-medium text-gray-800">
                            {student.programme.duration}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs text-gray-500">Admission Date</p>
                        <p className="mt-1 font-medium text-gray-800">
                            {formattedDate(student.admissionDate)}
                        </p>
                    </div>
                </div>
            </div>

            {/* Personal Information */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center gap-3">
                    <User className="text-blue-600" size={21} />
                    <h2 className="text-lg font-semibold text-[#101D3A]">
                        Personal Information
                    </h2>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                            <Mail size={15} />
                            Email Address
                        </div>
                        <p className="mt-1 font-medium text-gray-800">
                            {student.user.email}
                        </p>
                    </div>

                    <div>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                            <Phone size={15} />
                            Phone Number
                        </div>
                        <p className="mt-1 font-medium text-gray-800">
                            {student.user.phone || "Not provided"}
                        </p>
                    </div>

                    <div>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                            <User size={15} />
                            Account Status
                        </div>
                        <p className="mt-1 font-medium text-gray-800">
                            {student.user.status}
                        </p>
                    </div>

                    <div>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                            <CalendarDays size={15} />
                            Email Verification
                        </div>
                        <p className="mt-1 font-medium text-gray-800">
                            {student.user.emailVerified
                                ? "Verified"
                                : "Not verified"}
                        </p>
                    </div>
                </div>
            </div>

            {/* Admission Information */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center gap-3">
                    <BookOpen className="text-blue-600" size={21} />
                    <h2 className="text-lg font-semibold text-[#101D3A]">
                        Admission Information
                    </h2>
                </div>

                {student.admissionApplication ? (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                        <div>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                                <Hash size={15} />
                                Application Number
                            </div>
                            <p className="mt-1 font-medium text-gray-800">
                                {student.admissionApplication.applicationNumber}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs text-gray-500">
                                Application Status
                            </p>
                            <p className="mt-1 font-medium text-gray-800">
                                {student.admissionApplication.status}
                            </p>
                        </div>
                    </div>
                ) : (
                    <p className="text-sm text-gray-500">
                        No admission application is linked to this student.
                    </p>
                )}
            </div>

            <p className="text-xs text-gray-400">
                Student record created on {formattedDate(student.createdAt)}.
            </p>
        </div>
    );
}
