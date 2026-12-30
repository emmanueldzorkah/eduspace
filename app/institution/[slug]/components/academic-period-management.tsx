
"use client";

import { useState } from "react";
import {
    CalendarRange,
    Plus,
    Search,
    Pencil,
    Trash2,
    X,
    Save,
    CalendarDays,
} from "lucide-react";

type AcademicYear = {
    id: string;
    name: string;
    startDate: Date | string;
    endDate: Date | string;
};

type AcademicPeriod = {
    id: string;
    academicYearId: string;
    name: string;
    sequence: number;
    startDate: Date | string;
    endDate: Date | string;
    status: string;
    academicYear: {
        id: string;
        name: string;
        startDate: Date | string;
        endDate: Date | string;
    };
};

interface AcademicPeriodManagementProps {
    slug: string;
    initialAcademicPeriods: AcademicPeriod[];
    academicYears: AcademicYear[];
    calendarType: string;
    canManage: boolean;
}

type FormData = {
    academicYearId: string;
    name: string;
    sequence: string;
    startDate: string;
    endDate: string;
    status: string;
};

const emptyForm: FormData = {
    academicYearId: "",
    name: "",
    sequence: "1",
    startDate: "",
    endDate: "",
    status: "UPCOMING",
};

function formatDate(date: Date | string) {
    return new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function getDateInputValue(date: Date | string) {
    return new Date(date).toISOString().split("T")[0];
}

function getStatusStyle(status: string) {
    switch (status) {
        case "ACTIVE":
            return "bg-green-100 text-green-700";
        case "COMPLETED":
            return "bg-blue-100 text-blue-700";
        default:
            return "bg-yellow-100 text-yellow-700";
    }
}

export default function AcademicPeriodManagement({
    slug,
    initialAcademicPeriods,
    academicYears,
    calendarType,
    canManage,
}: AcademicPeriodManagementProps) {
    const [periods, setPeriods] = useState<AcademicPeriod[]>(
        initialAcademicPeriods
    );

    const [form, setForm] = useState<FormData>({
        ...emptyForm,
        academicYearId: academicYears[0]?.id ?? "",
    });

    const [editingId, setEditingId] = useState<string | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const endpoint = `/api/institutions/${slug}/academic-periods`;

    const filteredPeriods = periods.filter((period) => {
        const searchText = search.toLowerCase();

        return (
            period.name.toLowerCase().includes(searchText) ||
            period.academicYear.name.toLowerCase().includes(searchText)
        );
    });

    const selectedYear = academicYears.find(
        (year) => year.id === form.academicYearId
    );

    function openCreateForm() {
        setForm({
            ...emptyForm,
            academicYearId: academicYears[0]?.id ?? "",
        });
        setEditingId(null);
        setError("");
        setSuccess("");
        setShowForm(true);
    }

    function openEditForm(period: AcademicPeriod) {
        setForm({
            academicYearId: period.academicYearId,
            name: period.name,
            sequence: String(period.sequence),
            startDate: getDateInputValue(period.startDate),
            endDate: getDateInputValue(period.endDate),
            status: period.status,
        });

        setEditingId(period.id);
        setError("");
        setSuccess("");
        setShowForm(true);
    }

    function closeForm() {
        setShowForm(false);
        setEditingId(null);
        setForm({
            ...emptyForm,
            academicYearId: academicYears[0]?.id ?? "",
        });
        setError("");
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        setLoading(true);
        setError("");
        setSuccess("");

        try {
            const response = await fetch(endpoint, {
                method: editingId ? "PATCH" : "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    ...form,
                    sequence: Number(form.sequence),
                    ...(editingId ? { id: editingId } : {}),
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to save academic period.");
            }

            if (editingId) {
                setPeriods((previous) =>
                    previous.map((period) =>
                        period.id === editingId ? data.academicPeriod : period
                    )
                );
                setSuccess("Academic period updated successfully.");
            } else {
                setPeriods((previous) => [
                    ...previous,
                    data.academicPeriod,
                ]);
                setSuccess("Academic period created successfully.");
            }

            setShowForm(false);
            setEditingId(null);
            setForm({
                ...emptyForm,
                academicYearId: academicYears[0]?.id ?? "",
            });
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    }

    async function handleDelete(id: string, name: string) {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${name}"? This action cannot be undone.`
        );

        if (!confirmed) return;

        setError("");
        setSuccess("");

        try {
            const response = await fetch(endpoint, {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ id }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to delete academic period.");
            }

            setPeriods((previous) =>
                previous.filter((period) => period.id !== id)
            );

            setSuccess("Academic period deleted successfully.");
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong."
            );
        }
    }

    return (
        <div className="space-y-6">
            {/* Page heading */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <CalendarRange className="h-6 w-6 text-blue-600" />
                        <h1 className="text-2xl font-bold text-gray-900">
                            Academic Periods
                        </h1>
                    </div>

                    <p className="mt-1 text-sm text-gray-500">
                        Manage semesters and trimesters within academic years.
                    </p>
                </div>

                {canManage && (
                    <button
                        onClick={openCreateForm}
                        disabled={academicYears.length === 0}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Plus className="h-4 w-4" />
                        Add Academic Period
                    </button>
                )}
            </div>

            {/* Notifications */}
            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {success && (
                <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                    {success}
                </div>
            )}

            {/* Calendar information */}
            <div className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3">
                <p className="text-sm text-blue-800">
                    <span className="font-semibold">Academic Calendar:</span>{" "}
                    {calendarType === "TRIMESTER"
                        ? "Trimester-based"
                        : "Semester-based"}
                </p>

                <p className="mt-1 text-xs text-blue-700">
                    {calendarType === "TRIMESTER"
                        ? "You can organise each academic year into three academic periods."
                        : "You can organise each academic year into two academic periods."}
                </p>
            </div>

            {/* Academic period form */}
            {showForm && (
                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-5 flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-gray-900">
                            {editingId ? "Edit Academic Period" : "Create Academic Period"}
                        </h2>

                        <button
                            onClick={closeForm}
                            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                            aria-label="Close form"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Academic year */}
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Academic Year
                            </label>

                            <select
                                required
                                value={form.academicYearId}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        academicYearId: e.target.value,
                                        startDate: "",
                                        endDate: "",
                                    })
                                }
                                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="">Select Academic Year</option>

                                {academicYears.map((year) => (
                                    <option key={year.id} value={year.id}>
                                        {year.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Period name and sequence */}
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Period Name
                                </label>

                                <input
                                    type="text"
                                    required
                                    maxLength={100}
                                    placeholder={
                                        calendarType === "TRIMESTER"
                                            ? "e.g. Trimester 1"
                                            : "e.g. Semester 1"
                                    }
                                    value={form.name}
                                    onChange={(e) =>
                                        setForm({ ...form, name: e.target.value })
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Sequence
                                </label>

                                <input
                                    type="number"
                                    required
                                    min="1"
                                    step="1"
                                    value={form.sequence}
                                    onChange={(e) =>
                                        setForm({ ...form, sequence: e.target.value })
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                                <p className="mt-1 text-xs text-gray-500">
                                    Determines the order of periods within the academic year.
                                </p>
                            </div>
                        </div>

                        {/* Dates */}
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Start Date
                                </label>

                                <input
                                    type="date"
                                    required
                                    min={
                                        selectedYear
                                            ? getDateInputValue(selectedYear.startDate)
                                            : undefined
                                    }
                                    max={
                                        selectedYear
                                            ? getDateInputValue(selectedYear.endDate)
                                            : undefined
                                    }
                                    value={form.startDate}
                                    onChange={(e) =>
                                        setForm({ ...form, startDate: e.target.value })
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    End Date
                                </label>

                                <input
                                    type="date"
                                    required
                                    min={
                                        form.startDate ||
                                        (selectedYear
                                            ? getDateInputValue(selectedYear.startDate)
                                            : undefined)
                                    }
                                    max={
                                        selectedYear
                                            ? getDateInputValue(selectedYear.endDate)
                                            : undefined
                                    }
                                    value={form.endDate}
                                    onChange={(e) =>
                                        setForm({ ...form, endDate: e.target.value })
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>
                        </div>

                        {/* Status */}
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Period Status
                            </label>

                            <select
                                value={form.status}
                                onChange={(e) =>
                                    setForm({ ...form, status: e.target.value })
                                }
                                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="UPCOMING">Upcoming</option>
                                <option value="ACTIVE">Active</option>
                                <option value="COMPLETED">Completed</option>
                            </select>
                        </div>

                        {error && (
                            <p className="text-sm text-red-600">{error}</p>
                        )}

                        <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-4">
                            <button
                                type="button"
                                onClick={closeForm}
                                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={loading || academicYears.length === 0}
                                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <Save className="h-4 w-4" />
                                {loading
                                    ? "Saving..."
                                    : editingId
                                        ? "Update Period"
                                        : "Save Period"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Search */}
            <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                <input
                    type="text"
                    placeholder="Search periods or academic years..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
            </div>

            {/* Academic periods table */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-200 px-5 py-4">
                    <h2 className="font-semibold text-gray-900">
                        Academic Period Records
                    </h2>

                    <p className="mt-1 text-xs text-gray-500">
                        {filteredPeriods.length} academic period(s) found
                    </p>
                </div>

                {filteredPeriods.length === 0 ? (
                    <div className="px-6 py-14 text-center">
                        <CalendarDays className="mx-auto h-10 w-10 text-gray-300" />

                        <h3 className="mt-3 font-medium text-gray-900">
                            No academic periods found
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                            {search
                                ? "Try a different search term."
                                : academicYears.length === 0
                                    ? "Create an academic year before adding periods."
                                    : "Create your first academic period to get started."}
                        </p>

                        {canManage && !search && academicYears.length > 0 && (
                            <button
                                onClick={openCreateForm}
                                className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
                            >
                                <Plus className="h-4 w-4" />
                                Add Academic Period
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-5 py-3 font-medium">Period</th>
                                    <th className="px-5 py-3 font-medium">Academic Year</th>
                                    <th className="px-5 py-3 font-medium">Sequence</th>
                                    <th className="px-5 py-3 font-medium">Start Date</th>
                                    <th className="px-5 py-3 font-medium">End Date</th>
                                    <th className="px-5 py-3 font-medium">Status</th>

                                    {canManage && (
                                        <th className="px-5 py-3 text-right font-medium">
                                            Actions
                                        </th>
                                    )}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {filteredPeriods.map((period) => (
                                    <tr key={period.id} className="hover:bg-gray-50">
                                        <td className="px-5 py-4 font-medium text-gray-900">
                                            {period.name}
                                        </td>

                                        <td className="px-5 py-4 text-gray-600">
                                            {period.academicYear.name}
                                        </td>

                                        <td className="px-5 py-4 text-gray-600">
                                            {period.sequence}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                                            {formatDate(period.startDate)}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                                            {formatDate(period.endDate)}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getStatusStyle(period.status)}`}
                                            >
                                                {period.status}
                                            </span>
                                        </td>

                                        {canManage && (
                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        onClick={() => openEditForm(period)}
                                                        title="Edit academic period"
                                                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </button>

                                                    <button
                                                        onClick={() =>
                                                            handleDelete(period.id, period.name)
                                                        }
                                                        title="Delete academic period"
                                                        className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
