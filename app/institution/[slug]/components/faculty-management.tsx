
"use client";

import { useState } from "react";
import {
    Building2,
    Plus,
    X,
    GraduationCap,
    MapPin,
    Users,
    Pencil,
    Trash2,
} from "lucide-react";

interface Campus {
    id: string;
    name: string;
    code: string;
}

interface Faculty {
    id: string;
    name: string;
    code: string;
    campusId: string;
    campus: Campus;
    _count: {
        departments: number;
    };
}

interface FacultyManagementProps {
    slug: string;
    initialFaculties: Faculty[];
    campuses: Campus[];
    canManage: boolean;
}

const emptyForm = {
    campusId: "",
    name: "",
    code: "",
};

export default function FacultyManagement({
    slug,
    initialFaculties,
    campuses,
    canManage,
}: FacultyManagementProps) {
    const [faculties, setFaculties] = useState(initialFaculties);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [message, setMessage] = useState("");
    const [isError, setIsError] = useState(false);
    const [form, setForm] = useState(emptyForm);

    function openCreateForm() {
        setEditingId(null);
        setForm({
            ...emptyForm,
            campusId: campuses[0]?.id ?? "",
        });
        setMessage("");
        setIsError(false);
        setShowForm(true);
    }

    function openEditForm(faculty: Faculty) {
        setEditingId(faculty.id);
        setForm({
            campusId: faculty.campusId,
            name: faculty.name,
            code: faculty.code,
        });
        setMessage("");
        setIsError(false);
        setShowForm(true);
    }

    function closeForm() {
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm);
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setLoading(true);
        setMessage("");
        setIsError(false);

        try {
            const response = await fetch(
                `/api/institutions/${slug}/faculties`,
                {
                    method: editingId ? "PATCH" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(
                        editingId ? { ...form, id: editingId } : form
                    ),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to save faculty.");
            }

            setFaculties((current) => {
                const updated = editingId
                    ? current.map((faculty) =>
                        faculty.id === editingId ? result.faculty : faculty
                    )
                    : [...current, result.faculty];

                return updated.sort((a, b) =>
                    a.name.localeCompare(b.name)
                );
            });

            setMessage(result.message);
            closeForm();
        } catch (error) {
            setIsError(true);
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    }

    async function handleDelete(faculty: Faculty) {
        const confirmed = window.confirm(
            `Are you sure you want to delete ${faculty.name}?`
        );

        if (!confirmed) return;

        setDeletingId(faculty.id);
        setMessage("");
        setIsError(false);

        try {
            const response = await fetch(
                `/api/institutions/${slug}/faculties`,
                {
                    method: "DELETE",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ id: faculty.id }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "Unable to delete faculty."
                );
            }

            setFaculties((current) =>
                current.filter((item) => item.id !== faculty.id)
            );

            setMessage(result.message || "Faculty deleted successfully.");
        } catch (error) {
            setIsError(true);
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Something went wrong."
            );
        } finally {
            setDeletingId(null);
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-semibold text-[#101D3A]">
                        Registered Faculties
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                        Organise academic faculties under your campuses.
                    </p>
                </div>

                {canManage && (
                    <button
                        type="button"
                        onClick={openCreateForm}
                        disabled={campuses.length === 0}
                        className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Plus size={18} />
                        Add Faculty
                    </button>
                )}
            </div>

            {campuses.length === 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    You need to register at least one campus before creating a faculty.
                </div>
            )}

            {showForm && (
                <form
                    onSubmit={handleSubmit}
                    className="rounded-xl border bg-white p-6"
                >
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-[#101D3A]">
                            {editingId ? "Edit Faculty" : "Create New Faculty"}
                        </h3>

                        <button
                            type="button"
                            onClick={closeForm}
                            className="text-gray-500 hover:text-gray-800"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="mt-5 grid gap-5 md:grid-cols-2">
                        <label className="text-sm font-medium text-gray-700">
                            Faculty Name *
                            <input
                                required
                                minLength={2}
                                maxLength={150}
                                value={form.name}
                                onChange={(e) =>
                                    setForm({ ...form, name: e.target.value })
                                }
                                placeholder="e.g. Faculty of Science"
                                className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </label>

                        <label className="text-sm font-medium text-gray-700">
                            Faculty Code *
                            <input
                                required
                                minLength={2}
                                maxLength={20}
                                value={form.code}
                                onChange={(e) =>
                                    setForm({ ...form, code: e.target.value })
                                }
                                placeholder="e.g. FOS"
                                className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </label>
                    </div>

                    <label className="mt-5 block text-sm font-medium text-gray-700">
                        Assign to Campus *
                        <select
                            required
                            value={form.campusId}
                            onChange={(e) =>
                                setForm({ ...form, campusId: e.target.value })
                            }
                            className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="">Select a campus</option>
                            {campuses.map((campus) => (
                                <option key={campus.id} value={campus.id}>
                                    {campus.name} ({campus.code})
                                </option>
                            ))}
                        </select>
                    </label>

                    <div className="mt-6 flex gap-3">
                        <button
                            type="submit"
                            disabled={loading || campuses.length === 0}
                            className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                        >
                            {loading
                                ? "Saving..."
                                : editingId
                                    ? "Update Faculty"
                                    : "Create Faculty"}
                        </button>

                        <button
                            type="button"
                            onClick={closeForm}
                            className="rounded-lg border px-6 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {message && (
                <div
                    role="status"
                    className={`rounded-lg p-4 text-sm ${isError
                            ? "bg-red-50 text-red-700"
                            : "bg-green-50 text-green-700"
                        }`}
                >
                    {message}
                </div>
            )}

            {faculties.length === 0 ? (
                <div className="rounded-xl border border-dashed bg-white p-12 text-center">
                    <GraduationCap className="mx-auto h-10 w-10 text-gray-400" />

                    <h3 className="mt-4 font-semibold text-gray-800">
                        No faculties registered
                    </h3>

                    <p className="mt-2 text-sm text-gray-500">
                        Create your first faculty to organise your academic departments.
                    </p>
                </div>
            ) : (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {faculties.map((faculty) => (
                        <div
                            key={faculty.id}
                            className="rounded-xl border bg-white p-6"
                        >
                            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                <Building2 size={22} />
                            </div>

                            <h3 className="mt-4 font-semibold text-[#101D3A]">
                                {faculty.name}
                            </h3>

                            <p className="mt-1 text-xs font-medium text-blue-600">
                                {faculty.code}
                            </p>

                            <div className="mt-5 space-y-3 border-t pt-4">
                                <div className="flex items-center gap-2 text-sm text-gray-500">
                                    <MapPin size={17} />
                                    <span>{faculty.campus.name}</span>
                                </div>

                                <div className="flex items-center gap-2 text-sm text-gray-500">
                                    <Users size={17} />
                                    <span>
                                        {faculty._count.departments} Department(s)
                                    </span>
                                </div>
                            </div>

                            {canManage && (
                                <div className="mt-5 flex flex-wrap items-center gap-4">
                                    <button
                                        type="button"
                                        onClick={() => openEditForm(faculty)}
                                        disabled={deletingId === faculty.id}
                                        className="flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800 disabled:opacity-50"
                                    >
                                        <Pencil size={16} />
                                        Edit Faculty
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleDelete(faculty)}
                                        disabled={deletingId === faculty.id}
                                        className="flex items-center gap-2 text-sm font-semibold text-red-600 hover:text-red-800 disabled:opacity-50"
                                    >
                                        <Trash2 size={16} />
                                        {deletingId === faculty.id ? "Deleting..." : "Delete Faculty"}
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
