
"use client";

import { useCallback, useEffect, useState } from "react";
import {
    Plus,
    Search,
    Loader2,
    CalendarDays,
    X,
    Pencil,
    Trash2,
} from "lucide-react";

interface AcademicYear {
    id: string;
    name: string;
    status: string;
    startDate: string;
    endDate: string;
}

interface AdmissionCycle {
    id: string;
    name: string;
    description: string | null;
    startDate: string;
    endDate: string;
    status: string;
    academicYear: {
        id: string;
        name: string;
    };
    _count: {
        applications: number;
    };
}

interface Props {
    slug: string;
    academicYears: AcademicYear[];
    canManage: boolean;
}

export default function AdmissionCyclesManagement({
    slug,
    academicYears,
    canManage,
}: Props) {
    const [cycles, setCycles] = useState<AdmissionCycle[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [form, setForm] = useState({
        academicYearId: "",
        name: "",
        description: "",
        startDate: "",
        endDate: "",
    });

    const [editingCycle, setEditingCycle] = useState<AdmissionCycle | null>(null);

    const loadCycles = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await fetch(
                `/api/institutions/${slug}/admission-cycles`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to load admission cycles.");
            }

            setCycles(data.cycles || []);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load admission cycles."
            );
        } finally {
            setLoading(false);
        }
    }, [slug]);

    useEffect(() => {
        loadCycles();
    }, [loadCycles]);

    const handleAcademicYearChange = (academicYearId: string) => {
        const year = academicYears.find(
            (item) => item.id === academicYearId
        );

        setForm((previous) => ({
            ...previous,
            academicYearId,
            startDate: year
                ? year.startDate.slice(0, 10)
                : "",
            endDate: year
                ? year.endDate.slice(0, 10)
                : "",
        }));
    };

    const handleEdit = (cycle: AdmissionCycle) => {
        setEditingCycle(cycle);

        setForm({
            academicYearId: cycle.academicYear.id,
            name: cycle.name,
            description: cycle.description || "",
            startDate: cycle.startDate.slice(0, 10),
            endDate: cycle.endDate.slice(0, 10),
        });

        setError("");
        setMessage("");
        setShowForm(true);
    };

    const handleDelete = async (cycle: AdmissionCycle) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${cycle.name}"? This action cannot be undone.`
        );

        if (!confirmed) return;

        setError("");
        setMessage("");

        try {
            const response = await fetch(
                `/api/institutions/${slug}/admission-cycles?id=${cycle.id}`,
                {
                    method: "DELETE",
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Unable to delete admission cycle."
                );
            }

            setMessage(data.message || "Admission cycle deleted successfully.");

            await loadCycles();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to delete admission cycle."
            );
        }
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        setMessage("");

        try {
            const response = await fetch(
                `/api/institutions/${slug}/admission-cycles`,
                {
                    method: editingCycle ? "PATCH" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        ...form,
                        ...(editingCycle ? { id: editingCycle.id } : {}),
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Unable to save admission cycle."
                );
            }

            setMessage(
                data.message || "Admission cycle saved successfully."
            );

            setForm({
                academicYearId: "",
                name: "",
                description: "",
                startDate: "",
                endDate: "",
            });

            setEditingCycle(null);
            setShowForm(false);

            await loadCycles();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to save admission cycle."
            );
        } finally {
            setSaving(false);
        }
    };
    

    const filteredCycles = cycles.filter((cycle) =>
        [
            cycle.name,
            cycle.academicYear.name,
            cycle.status,
        ].some((value) =>
            value.toLowerCase().includes(search.toLowerCase())
        )
    );

    const formatDate = (date: string) =>
        new Date(date).toLocaleDateString();

    const statusStyle = (status: string) => {
        switch (status) {
            case "OPEN":
                return "bg-green-100 text-green-700";
            case "CLOSED":
                return "bg-red-100 text-red-700";
            case "UNDER_REVIEW":
                return "bg-blue-100 text-blue-700";
            case "COMPLETED":
                return "bg-purple-100 text-purple-700";
            case "ARCHIVED":
                return "bg-gray-100 text-gray-600";
            default:
                return "bg-yellow-100 text-yellow-700";
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Admissions
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Manage admission cycles and application periods.
                    </p>
                </div>

                {canManage && (
                    <button
                        type="button"
                        onClick={() => {
                            setError("");
                            setMessage("");
                            setShowForm(true);
                        }}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                    >
                        <Plus size={18} />
                        Create Admission Cycle
                    </button>
                )}
            </div>

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {message && (
                <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                    {message}
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <p className="text-sm text-gray-500">Total Cycles</p>
                    <p className="mt-2 text-2xl font-bold text-gray-900">
                        {cycles.length}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <p className="text-sm text-gray-500">Open Cycles</p>
                    <p className="mt-2 text-2xl font-bold text-green-600">
                        {cycles.filter((cycle) => cycle.status === "OPEN").length}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <p className="text-sm text-gray-500">Total Applications</p>
                    <p className="mt-2 text-2xl font-bold text-blue-600">
                        {cycles.reduce(
                            (total, cycle) => total + cycle._count.applications,
                            0
                        )}
                    </p>
                </div>
            </div>

            {showForm && (
                <div className="rounded-xl border border-gray-200 bg-white p-6">
                    <div className="mb-5 flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-gray-900">
                            Create Admission Cycle
                        </h2>

                        <button
                            type="button"
                            onClick={() => setShowForm(false)}
                            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                                Admission Cycle Name
                            </label>
                            <input
                                required
                                minLength={3}
                                maxLength={200}
                                value={form.name}
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        name: event.target.value,
                                    })
                                }
                                placeholder="e.g. 2027/2028 Undergraduate Admissions"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                                Academic Year
                            </label>
                            <select
                                required
                                value={form.academicYearId}
                                onChange={(event) =>
                                    handleAcademicYearChange(event.target.value)
                                }
                                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                            >
                                <option value="">Select academic year</option>
                                {academicYears.map((year) => (
                                    <option key={year.id} value={year.id}>
                                        {year.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                                Description
                            </label>
                            <textarea
                                rows={3}
                                maxLength={2000}
                                value={form.description}
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        description: event.target.value,
                                    })
                                }
                                placeholder="Optional description of this admission cycle"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700">
                                    Opening Date
                                </label>
                                <input
                                    required
                                    type="date"
                                    value={form.startDate}
                                    min={
                                        academicYears.find(
                                            (year) => year.id === form.academicYearId
                                        )?.startDate.slice(0, 10)
                                    }
                                    max={
                                        academicYears.find(
                                            (year) => year.id === form.academicYearId
                                        )?.endDate.slice(0, 10)
                                    }
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            startDate: event.target.value,
                                        })
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700">
                                    Closing Date
                                </label>
                                <input
                                    required
                                    type="date"
                                    value={form.endDate}
                                    min={form.startDate || undefined}
                                    max={
                                        academicYears.find(
                                            (year) => year.id === form.academicYearId
                                        )?.endDate.slice(0, 10)
                                    }
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            endDate: event.target.value,
                                        })
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                            <button
                                type="button"
                                onClick={() => setShowForm(false)}
                                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={saving}
                                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                            >
                                {saving ? (
                                    <Loader2 size={17} className="animate-spin" />
                                ) : (
                                    <Plus size={17} />
                                )}
                                {saving ? "Creating..." : "Create Cycle"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="rounded-xl border border-gray-200 bg-white">
                <div className="flex flex-col gap-4 border-b border-gray-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-semibold text-gray-900">
                            Admission Cycles
                        </h2>
                        <p className="mt-1 text-sm text-gray-500">
                            All admission periods for this institution.
                        </p>
                    </div>

                    <div className="relative w-full sm:max-w-xs">
                        <Search
                            size={17}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search admission cycles..."
                            className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-16">
                        <Loader2 size={28} className="animate-spin text-blue-600" />
                    </div>
                ) : filteredCycles.length === 0 ? (
                    <div className="px-6 py-16 text-center">
                        <CalendarDays
                            size={38}
                            className="mx-auto text-gray-300"
                        />
                        <h3 className="mt-3 font-medium text-gray-900">
                            No admission cycles found
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                            Create an admission cycle to begin managing applications.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-gray-600">
                                <tr>
                                    <th className="px-5 py-3 font-medium">Admission Cycle</th>
                                    <th className="px-5 py-3 font-medium">Academic Year</th>
                                    <th className="px-5 py-3 font-medium">Application Period</th>
                                    <th className="px-5 py-3 font-medium">Applications</th>
                                    <th className="px-5 py-3 font-medium">Status</th>
                                    <th className="px-5 py-3 font-medium">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {filteredCycles.map((cycle) => (
                                    <tr key={cycle.id} className="hover:bg-gray-50">
                                        <td className="px-5 py-4">
                                            <p className="font-medium text-gray-900">
                                                {cycle.name}
                                            </p>
                                            {cycle.description && (
                                                <p className="mt-1 max-w-xs truncate text-xs text-gray-500">
                                                    {cycle.description}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-5 py-4 text-gray-600">
                                            {cycle.academicYear.name}
                                        </td>
                                        <td className="px-5 py-4 whitespace-nowrap text-gray-600">
                                            {formatDate(cycle.startDate)} – {formatDate(cycle.endDate)}
                                        </td>
                                        <td className="px-5 py-4 text-gray-600">
                                            {cycle._count.applications}
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle(cycle.status)}`}>
                                                {cycle.status.replaceAll("_", " ")}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4">
                                            {canManage && (
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEdit(cycle)}
                                                        title="Edit admission cycle"
                                                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(cycle)}
                                                        title="Delete admission cycle"
                                                        className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>
                                                </div>
                                            )}
                                        </td>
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

