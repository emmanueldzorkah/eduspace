
"use client";
import Link from "next/link";
import { useMemo, useState } from "react";

import {
    Users,
    UserPlus,
    Search,
    Download,
    X,
    RefreshCw,
    CheckCircle,
    AlertCircle,
    GraduationCap,
} from "lucide-react";

interface Student {
    id: string;
    studentNumber: string;
    admissionDate: string | Date;
    currentLevel: number;
    status: "ACTIVE" | "DEFERRED" | "SUSPENDED" | "WITHDRAWN" | "GRADUATED";
    createdAt: string | Date;
    user: {
        id: string;
        firstName: string;
        lastName: string;
        otherNames: string | null;
        email: string;
        phone: string | null;
    };
    programme: {
        id: string;
        name: string;
        code: string;
        qualification: string;
    };
}

interface Programme {
    id: string;
    name: string;
    code: string;
    qualification: string;
}

interface StudentsManagementProps {
    slug: string;
    initialStudents: Student[];
    programmes: Programme[];
    canManage: boolean;
}

const statuses = [
    "ACTIVE",
    "DEFERRED",
    "SUSPENDED",
    "WITHDRAWN",
    "GRADUATED",
] as const;

export default function StudentsManagement({
    slug,
    initialStudents,
    programmes,
    canManage,
}: StudentsManagementProps) {
    const [students, setStudents] = useState(initialStudents);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [programmeFilter, setProgrammeFilter] = useState("ALL");
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [lookupUser, setLookupUser] = useState<{
        id: string;
        firstName: string;
        lastName: string;
        otherNames: string | null;
        email: string;
        phone: string | null;
    } | null>(null);

    const [form, setForm] = useState({
        email: "",
        studentNumber: "",
        programmeId: "",
        admissionDate: new Date().toISOString().slice(0, 10),
        currentLevel: "1",
        admissionApplicationId: "",
    });

    const [currentPage, setCurrentPage] = useState(1);
    const studentsPerPage = 10;

    const filteredStudents = useMemo(() => {
        const query = search.toLowerCase().trim();

        return students.filter((student) => {
            const fullName = [
                student.user.firstName,
                student.user.otherNames || "",
                student.user.lastName,
            ].join(" ").toLowerCase();

            const matchesSearch =
                !query ||
                fullName.includes(query) ||
                student.studentNumber.toLowerCase().includes(query) ||
                student.user.email.toLowerCase().includes(query) ||
                student.programme.name.toLowerCase().includes(query);

            const matchesStatus =
                statusFilter === "ALL" ||
                student.status === statusFilter;

            const matchesProgramme =
                programmeFilter === "ALL" ||
                student.programme.id === programmeFilter;

            return matchesSearch && matchesStatus && matchesProgramme;
        });
    }, [students, search, statusFilter, programmeFilter]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredStudents.length / studentsPerPage)
    );

    const paginatedStudents = filteredStudents.slice(
        (currentPage - 1) * studentsPerPage,
        currentPage * studentsPerPage
    );

    function resetForm() {
        setForm({
            email: "",
            studentNumber: "",
            programmeId: "",
            admissionDate: new Date().toISOString().slice(0, 10),
            currentLevel: "1",
            admissionApplicationId: "",
        });
        setLookupUser(null);
        setError("");
    }

    async function lookupStudentAccount() {
        setError("");
        setMessage("");
        setLookupUser(null);

        if (!form.email.trim()) {
            setError("Enter the student's email address.");
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(
                `/api/institutions/${slug}/students/lookup?email=${encodeURIComponent(form.email.trim())}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to find user account.");
            }

            setLookupUser(data.user);
            setMessage("Account verified. You can proceed with registration.");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to look up user account."
            );
        } finally {
            setLoading(false);
        }
    }

    async function loadStudents() {
        setLoading(true);

        try {
            const response = await fetch(
                `/api/institutions/${slug}/students`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to load students.");
            }

            setStudents(data.students);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load students."
            );
        } finally {
            setLoading(false);
        }
    }

    async function registerStudent(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setMessage("");

        if (!lookupUser) {
            setError("Verify the student's email address first.");
            return;
        }

        if (!form.programmeId) {
            setError("Select a programme.");
            return;
        }

        setSaving(true);

        try {
            const response = await fetch(
                `/api/institutions/${slug}/students`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        userId: lookupUser.id,
                        programmeId: form.programmeId,
                        studentNumber: form.studentNumber,
                        admissionDate: form.admissionDate,
                        currentLevel: Number(form.currentLevel),
                        ...(form.admissionApplicationId.trim()
                            ? {
                                admissionApplicationId:
                                    form.admissionApplicationId.trim(),
                            }
                            : {}),
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Student registration failed.");
            }

            setStudents((previous) => [data.student, ...previous]);
            setMessage("Student registered successfully.");
            resetForm();
            setShowForm(false);
            setCurrentPage(1);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to register student."
            );
        } finally {
            setSaving(false);
        }
    }

    function exportCSV() {
        const headers = [
            "Student Number",
            "First Name",
            "Other Names",
            "Last Name",
            "Email",
            "Phone",
            "Programme",
            "Programme Code",
            "Level",
            "Admission Date",
            "Status",
        ];

        const rows = filteredStudents.map((student) => [
            student.studentNumber,
            student.user.firstName,
            student.user.otherNames || "",
            student.user.lastName,
            student.user.email,
            student.user.phone || "",
            student.programme.name,
            student.programme.code,
            student.currentLevel,
            new Date(student.admissionDate).toLocaleDateString(),
            student.status,
        ]);

        const escapeCSV = (value: string | number) =>
            `"${String(value).replace(/"/g, '""')}"`;

        const csv = [
            headers.map(escapeCSV).join(","),
            ...rows.map((row) => row.map(escapeCSV).join(",")),
        ].join("\n");

        const blob = new Blob(["\uFEFF" + csv], {
            type: "text/csv;charset=utf-8;",
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "eduspace-students.csv";
        link.click();

        URL.revokeObjectURL(url);
    }

    function getStatusStyle(status: string) {
        switch (status) {
            case "ACTIVE":
                return "bg-green-100 text-green-700";
            case "DEFERRED":
                return "bg-yellow-100 text-yellow-700";
            case "SUSPENDED":
                return "bg-red-100 text-red-700";
            case "GRADUATED":
                return "bg-blue-100 text-blue-700";
            default:
                return "bg-gray-100 text-gray-700";
        }
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-[#101D3A]">
                        Student Management
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Manage student records and institutional registration.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={loadStudents}
                        disabled={loading}
                        className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>

                    <button
                        type="button"
                        onClick={exportCSV}
                        className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        <Download size={16} />
                        Export CSV
                    </button>

                    {canManage && (
                        <button
                            type="button"
                            onClick={() => {
                                resetForm();
                                setShowForm(true);
                            }}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                        >
                            <UserPlus size={17} />
                            Register Student
                        </button>
                    )}
                </div>
            </div>

            {/* Notifications */}
            {error && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    {error}
                    <button
                        type="button"
                        onClick={() => setError("")}
                        className="ml-auto"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {message && (
                <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                    <CheckCircle size={18} className="mt-0.5 shrink-0" />
                    {message}
                    <button
                        type="button"
                        onClick={() => setMessage("")}
                        className="ml-auto"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {/* Summary */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">Total Students</p>
                        <Users className="text-blue-600" size={21} />
                    </div>
                    <p className="mt-3 text-2xl font-bold text-[#101D3A]">
                        {students.length}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">Active Students</p>
                        <CheckCircle className="text-green-600" size={21} />
                    </div>
                    <p className="mt-3 text-2xl font-bold text-[#101D3A]">
                        {students.filter((s) => s.status === "ACTIVE").length}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">Deferred</p>
                        <AlertCircle className="text-yellow-600" size={21} />
                    </div>
                    <p className="mt-3 text-2xl font-bold text-[#101D3A]">
                        {students.filter((s) => s.status === "DEFERRED").length}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">Programmes</p>
                        <GraduationCap className="text-blue-600" size={21} />
                    </div>
                    <p className="mt-3 text-2xl font-bold text-[#101D3A]">
                        {new Set(students.map((s) => s.programme.id)).size}
                    </p>
                </div>
            </div>

            {/* Filters */}
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div className="relative">
                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setCurrentPage(1);
                            }}
                            placeholder="Search students..."
                            className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <select
                        value={programmeFilter}
                        onChange={(event) => {
                            setProgrammeFilter(event.target.value);
                            setCurrentPage(1);
                        }}
                        className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    >
                        <option value="ALL">All Programmes</option>
                        {programmes.map((programme) => (
                            <option key={programme.id} value={programme.id}>
                                {programme.code} - {programme.name}
                            </option>
                        ))}
                    </select>

                    <select
                        value={statusFilter}
                        onChange={(event) => {
                            setStatusFilter(event.target.value);
                            setCurrentPage(1);
                        }}
                        className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    >
                        <option value="ALL">All Statuses</option>
                        {statuses.map((status) => (
                            <option key={status} value={status}>
                                {status.replace("_", " ")}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Student Table */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
                    <div>
                        <h2 className="font-semibold text-[#101D3A]">
                            Institution Students
                        </h2>
                        <p className="mt-1 text-xs text-gray-500">
                            {filteredStudents.length} student(s) found
                        </p>
                    </div>
                </div>

                {paginatedStudents.length === 0 ? (
                    <div className="px-6 py-16 text-center">
                        <Users
                            size={38}
                            className="mx-auto text-gray-300"
                        />
                        <h3 className="mt-3 font-semibold text-gray-700">
                            No students found
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                            No student records match your search or filters.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-5 py-4">Student</th>
                                    <th className="px-5 py-4">Student Number</th>
                                    <th className="px-5 py-4">Programme</th>
                                    <th className="px-5 py-4">Level</th>
                                    <th className="px-5 py-4">Admission Date</th>
                                    <th className="px-5 py-4">Status</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {paginatedStudents.map((student) => (
                                    <tr
                                        key={student.id}
                                        className="hover:bg-gray-50"
                                    >
                                        <td className="px-5 py-4">
                                            <Link
                                                href={`/institution/${slug}/students/${student.id}`}
                                                className="font-medium text-gray-900 hover:text-blue-600 hover:underline"
                                            >
                                                {student.user.firstName}{" "}
                                                {student.user.otherNames || ""}{" "}
                                                {student.user.lastName}
                                            </Link>

                                            <p className="mt-1 text-xs text-gray-500">
                                                {student.user.email}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4 font-medium text-gray-700">
                                            {student.studentNumber}
                                        </td>

                                        <td className="px-5 py-4">
                                            <p className="font-medium text-gray-700">
                                                {student.programme.code}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-500">
                                                {student.programme.name}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4 text-gray-700">
                                            Level {student.currentLevel}
                                        </td>

                                        <td className="px-5 py-4 text-gray-600">
                                            {new Date(
                                                student.admissionDate
                                            ).toLocaleDateString()}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getStatusStyle(student.status)}`}
                                            >
                                                {student.status.replace("_", " ")}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-gray-500">
                        Showing{" "}
                        {filteredStudents.length === 0
                            ? 0
                            : (currentPage - 1) * studentsPerPage + 1}
                        {" "}to{" "}
                        {Math.min(
                            currentPage * studentsPerPage,
                            filteredStudents.length
                        )}{" "}
                        of {filteredStudents.length} students
                    </p>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={currentPage <= 1}
                            onClick={() => setCurrentPage((page) => page - 1)}
                            className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Previous
                        </button>

                        <span className="text-sm text-gray-600">
                            Page {currentPage} of {totalPages}
                        </span>

                        <button
                            type="button"
                            disabled={currentPage >= totalPages}
                            onClick={() => setCurrentPage((page) => page + 1)}
                            className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Next
                        </button>
                    </div>
                </div>
            </div>

            {/* Registration Modal */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
                    <div className="my-auto w-full max-w-2xl rounded-xl bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                            <div>
                                <h2 className="text-lg font-bold text-[#101D3A]">
                                    Register Student
                                </h2>
                                <p className="mt-1 text-xs text-gray-500">
                                    Link an existing EduSpace account to this institution.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setShowForm(false);
                                    resetForm();
                                }}
                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={registerStudent} className="space-y-5 p-6">
                            {/* Account lookup */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Student Email Address
                                </label>

                                <div className="flex flex-col gap-2 sm:flex-row">
                                    <input
                                        type="email"
                                        required
                                        value={form.email}
                                        disabled={!!lookupUser}
                                        onChange={(event) =>
                                            setForm({
                                                ...form,
                                                email: event.target.value,
                                            })
                                        }
                                        placeholder="student@example.com"
                                        className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 disabled:bg-gray-100"
                                    />

                                    {!lookupUser ? (
                                        <button
                                            type="button"
                                            onClick={lookupStudentAccount}
                                            disabled={loading}
                                            className="rounded-lg bg-[#101D3A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1b315c] disabled:opacity-50"
                                        >
                                            {loading ? "Checking..." : "Verify Account"}
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setLookupUser(null);
                                                setForm({
                                                    ...form,
                                                    email: "",
                                                });
                                                setMessage("");
                                            }}
                                            className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                                        >
                                            Change
                                        </button>
                                    )}
                                </div>
                            </div>

                            {lookupUser && (
                                <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                                    <div className="flex items-center gap-2 text-sm font-semibold text-green-800">
                                        <CheckCircle size={17} />
                                        Account verified
                                    </div>
                                    <p className="mt-2 text-sm text-gray-700">
                                        {lookupUser.firstName}{" "}
                                        {lookupUser.otherNames || ""}{" "}
                                        {lookupUser.lastName}
                                    </p>
                                    <p className="text-xs text-gray-600">
                                        {lookupUser.email}
                                    </p>
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-gray-700">
                                        Student Number
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={form.studentNumber}
                                        onChange={(event) =>
                                            setForm({
                                                ...form,
                                                studentNumber: event.target.value,
                                            })
                                        }
                                        placeholder="e.g. EDU/2027/001"
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-gray-700">
                                        Programme
                                    </label>
                                    <select
                                        required
                                        value={form.programmeId}
                                        onChange={(event) =>
                                            setForm({
                                                ...form,
                                                programmeId: event.target.value,
                                            })
                                        }
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                    >
                                        <option value="">Select Programme</option>
                                        {programmes.map((programme) => (
                                            <option
                                                key={programme.id}
                                                value={programme.id}
                                            >
                                                {programme.code} - {programme.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-gray-700">
                                        Admission Date
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={form.admissionDate}
                                        onChange={(event) =>
                                            setForm({
                                                ...form,
                                                admissionDate: event.target.value,
                                            })
                                        }
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-gray-700">
                                        Current Level
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        min="1"
                                        max="20"
                                        value={form.currentLevel}
                                        onChange={(event) =>
                                            setForm({
                                                ...form,
                                                currentLevel: event.target.value,
                                            })
                                        }
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="mb-2 block text-sm font-medium text-gray-700">
                                        Admission Application ID{" "}
                                        <span className="font-normal text-gray-400">
                                            (Optional)
                                        </span>
                                    </label>
                                    <input
                                        type="text"
                                        value={form.admissionApplicationId}
                                        onChange={(event) =>
                                            setForm({
                                                ...form,
                                                admissionApplicationId: event.target.value,
                                            })
                                        }
                                        placeholder="Enter accepted application ID if applicable"
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-5 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowForm(false);
                                        resetForm();
                                    }}
                                    className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving || !lookupUser}
                                    className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {saving ? "Registering..." : "Register Student"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
