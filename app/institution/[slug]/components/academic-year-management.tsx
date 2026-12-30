
"use client";

import { useState } from "react";
import {
    CalendarDays,
    Plus,
    Search,
    Pencil,
    Trash2,
    X,
    Save,
} from "lucide-react";

type AcademicPeriod = {
    id: string;
    name: string;
    sequence: number;
    startDate: Date | string;
    endDate: Date | string;
    status: string;
};

type AcademicYear = {
    id: string;
    name: string;
    startDate: Date | string;
    endDate: Date | string;
    status: string;
    periods: AcademicPeriod[];
};

interface AcademicYearManagementProps {
    slug: string;
    initialAcademicYears: AcademicYear[];
    calendarType: string;
    canManage: boolean;
}

type FormData = {
    name: string;
    startDate: string;
    endDate: string;
    status: string;
};

const emptyForm: FormData = {
    name: "",
    startDate: "",
    endDate: "",
    status: "PLANNING",
};

function formatDate(date: Date | string) {
    return new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function getStatusStyle(status: string) {
    switch (status) {
        case "ACTIVE":
            return "bg-green-100 text-green-700";
        case "COMPLETED":
            return "bg-blue-100 text-blue-700";
        case "ARCHIVED":
            return "bg-gray-100 text-gray-600";
        default:
            return "bg-yellow-100 text-yellow-700";
    }
}

export default function AcademicYearManagement({
    slug,
    initialAcademicYears,
    calendarType,
    canManage,
}: AcademicYearManagementProps) {
    const [academicYears, setAcademicYears] =
        useState<AcademicYear[]>(initialAcademicYears);

    const [form, setForm] = useState<FormData>(emptyForm);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const endpoint = `/api/institutions/${slug}/academic-years`;

    const filteredYears = academicYears.filter((year) =>
        year.name.toLowerCase().includes(search.toLowerCase())
    );

    function openCreateForm() {
        setForm(emptyForm);
        setEditingId(null);
        setError("");
        setSuccess("");
        setShowForm(true);
    }

    function openEditForm(year: AcademicYear) {
        setForm({
            name: year.name,
            startDate: new Date(year.startDate).toISOString().split("T")[0],
            endDate: new Date(year.endDate).toISOString().split("T")[0],
            status: year.status,
        });

        setEditingId(year.id);
        setError("");
        setSuccess("");
        setShowForm(true);
    }

    function closeForm() {
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm);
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
                    ...(editingId ? { id: editingId } : {}),
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to save academic year.");
            }

            if (editingId) {
                setAcademicYears((previous) =>
                    previous.map((year) =>
                        year.id === editingId ? data.academicYear : year
                    )
                );
                setSuccess("Academic year updated successfully.");
            } else {
                setAcademicYears((previous) => [
                    data.academicYear,
                    ...previous,
                ]);
                setSuccess("Academic year created successfully.");
            }

            setShowForm(false);
            setEditingId(null);
            setForm(emptyForm);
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
                throw new Error(data.message || "Unable to delete academic year.");
            }

            setAcademicYears((previous) =>
                previous.filter((year) => year.id !== id)
            );

            setSuccess("Academic year deleted successfully.");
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
                        <CalendarDays className="h-6 w-6 text-blue-600" />
                        <h1 className="text-2xl font-bold text-gray-900">
                            Academic Years
                        </h1>
                    </div>

                    <p className="mt-1 text-sm text-gray-500">
                        Manage academic years and their academic periods.
                    </p>
                </div>

                {canManage && (
                    <button
                        onClick={openCreateForm}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                    >
                        <Plus className="h-4 w-4" />
                        Add Academic Year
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

            {/* Academic year form */}
            {showForm && (
                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-5 flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-gray-900">
                            {editingId ? "Edit Academic Year" : "Create Academic Year"}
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
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Academic Year Name
                            </label>

                            <input
                                type="text"
                                required
                                maxLength={100}
                                placeholder="e.g. 2026/2027 Academic Year"
                                value={form.name}
                                onChange={(e) =>
                                    setForm({ ...form, name: e.target.value })
                                }
                                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Start Date
                                </label>

                                <input
                                    type="date"
                                    required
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
                                    min={form.startDate || undefined}
                                    value={form.endDate}
                                    onChange={(e) =>
                                        setForm({ ...form, endDate: e.target.value })
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Academic Year Status
                            </label>

                            <select
                                value={form.status}
                                onChange={(e) =>
                                    setForm({ ...form, status: e.target.value })
                                }
                                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="PLANNING">Planning</option>
                                <option value="ACTIVE">Active</option>
                                <option value="COMPLETED">Completed</option>
                                <option value="ARCHIVED">Archived</option>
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
                                disabled={loading}
                                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <Save className="h-4 w-4" />
                                {loading
                                    ? "Saving..."
                                    : editingId
                                        ? "Update Academic Year"
                                        : "Save Academic Year"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Calendar information */}
            <div className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3">
                <p className="text-sm text-blue-800">
                    <span className="font-semibold">Academic Calendar:</span>{" "}
                    {calendarType === "TRIMESTER" ? "Trimester-based" : "Semester-based"}
                </p>
                <p className="mt-1 text-xs text-blue-700">
                    {calendarType === "TRIMESTER"
                        ? "Academic years can be organised into three periods."
                        : "Academic years can be organised into two periods."}
                </p>
            </div>

            {/* Search */}
            <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                <input
                    type="text"
                    placeholder="Search academic years..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
            </div>

            {/* Academic years table */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-200 px-5 py-4">
                    <h2 className="font-semibold text-gray-900">
                        Academic Year Records
                    </h2>
                    <p className="mt-1 text-xs text-gray-500">
                        {filteredYears.length} academic year(s) found
                    </p>
                </div>

                {filteredYears.length === 0 ? (
                    <div className="px-6 py-14 text-center">
                        <CalendarDays className="mx-auto h-10 w-10 text-gray-300" />

                        <h3 className="mt-3 font-medium text-gray-900">
                            No academic years found
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                            {search
                                ? "Try a different search term."
                                : "Create your first academic year to get started."}
                        </p>

                        {canManage && !search && (
                            <button
                                onClick={openCreateForm}
                                className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
                            >
                                <Plus className="h-4 w-4" />
                                Add Academic Year
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-5 py-3 font-medium">
                                        Academic Year
                                    </th>
                                    <th className="px-5 py-3 font-medium">
                                        Start Date
                                    </th>
                                    <th className="px-5 py-3 font-medium">
                                        End Date
                                    </th>
                                    <th className="px-5 py-3 font-medium">
                                        Periods
                                    </th>
                                    <th className="px-5 py-3 font-medium">
                                        Status
                                    </th>
                                    {canManage && (
                                        <th className="px-5 py-3 text-right font-medium">
                                            Actions
                                        </th>
                                    )}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {filteredYears.map((year) => (
                                    <tr key={year.id} className="hover:bg-gray-50">
                                        <td className="px-5 py-4 font-medium text-gray-900">
                                            {year.name}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                                            {formatDate(year.startDate)}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                                            {formatDate(year.endDate)}
                                        </td>

                                        <td className="px-5 py-4 text-gray-600">
                                            {year.periods?.length ?? 0}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getStatusStyle(year.status)}`}
                                            >
                                                {year.status.replace("_", " ")}
                                            </span>
                                        </td>

                                        {canManage && (
                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        onClick={() => openEditForm(year)}
                                                        title="Edit academic year"
                                                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </button>

                                                    <button
                                                        onClick={() =>
                                                            handleDelete(year.id, year.name)
                                                        }
                                                        title="Delete academic year"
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
