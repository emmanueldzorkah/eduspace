
"use client";

import { useState } from "react";
import {
    Plus,
    Pencil,
    Trash2,
    X,
    Building2,
    Search,
} from "lucide-react";

interface Faculty {
    id: string;
    name: string;
    code: string;
}

interface Department {
    id: string;
    name: string;
    code: string;
    facultyId: string;
    faculty: Faculty;
}

interface DepartmentManagementProps {
    slug: string;
    initialDepartments: Department[];
    faculties: Faculty[];
    canManage: boolean;
}

export default function DepartmentManagement({
    slug,
    initialDepartments,
    faculties,
    canManage,
}: DepartmentManagementProps) {
    const [departments, setDepartments] = useState(initialDepartments);
    const [search, setSearch] = useState("");
    const [selectedFacultyId, setSelectedFacultyId] = useState("all");
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [name, setName] = useState("");
    const [code, setCode] = useState("");
    const [facultyId, setFacultyId] = useState("");
    const [loading, setLoading] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const apiUrl = `/api/institutions/${slug}/departments`;

    const filteredDepartments = departments.filter((department) => {
        const query = search.toLowerCase();

        return (
            (selectedFacultyId === "all" ||
                department.facultyId === selectedFacultyId) &&
            (department.name.toLowerCase().includes(query) ||
                department.code.toLowerCase().includes(query) ||
                department.faculty.name.toLowerCase().includes(query))
        );
    });

    function resetForm() {
        setName("");
        setCode("");
        setFacultyId("");
        setEditingId(null);
        setShowForm(false);
        setError("");
    }

    function openCreateForm() {
        setMessage("");
        setError("");
        setEditingId(null);
        setName("");
        setCode("");
        setFacultyId(faculties[0]?.id ?? "");
        setShowForm(true);
    }

    function openEditForm(department: Department) {
        setMessage("");
        setError("");
        setEditingId(department.id);
        setName(department.name);
        setCode(department.code);
        setFacultyId(department.facultyId);
        setShowForm(true);
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        setLoading(true);
        setError("");
        setMessage("");

        try {
            const payload = {
                name,
                code,
                facultyId,
                ...(editingId ? { id: editingId } : {}),
            };

            const response = await fetch(apiUrl, {
                method: editingId ? "PATCH" : "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || data.message || "Unable to save department.");
            }

            const savedDepartment: Department = data.department ?? data;

            if (editingId) {
                setDepartments((current) =>
                    current.map((department) =>
                        department.id === editingId ? savedDepartment : department
                    )
                );
                setMessage("Department updated successfully.");
            } else {
                setDepartments((current) =>
                    [...current, savedDepartment].sort((a, b) =>
                        a.name.localeCompare(b.name)
                    )
                );
                setMessage("Department created successfully.");
            }

            resetForm();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    }

    async function handleDelete(id: string) {
        const confirmed = window.confirm(
            "Are you sure you want to delete this department?"
        );

        if (!confirmed) return;

        setDeletingId(id);
        setError("");
        setMessage("");

        try {
            const response = await fetch(apiUrl, {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ id }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || data.message || "Unable to delete department.");
            }

            setDepartments((current) =>
                current.filter((department) => department.id !== id)
            );

            setMessage("Department deleted successfully.");
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong."
            );
        } finally {
            setDeletingId(null);
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Departments
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Manage academic departments within your faculties.
                    </p>
                </div>

                {canManage && (
                    <button
                        type="button"
                        onClick={openCreateForm}
                        disabled={faculties.length === 0}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Plus size={18} />
                        Add Department
                    </button>
                )}
            </div>

            {message && (
                <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                    {message}
                </div>
            )}

            {error && !showForm && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {faculties.length === 0 && (
                <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
                    No faculties have been created yet. Create a faculty before adding departments.
                </div>
            )}

            {showForm && (
                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-5 flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-gray-900">
                            {editingId ? "Edit Department" : "Create Department"}
                        </h2>

                        <button
                            type="button"
                            onClick={resetForm}
                            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                            aria-label="Close form"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {error && (
                        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Faculty
                            </label>

                            <select
                                value={facultyId}
                                onChange={(e) => setFacultyId(e.target.value)}
                                required
                                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="">Select faculty</option>
                                {faculties.map((faculty) => (
                                    <option key={faculty.id} value={faculty.id}>
                                        {faculty.name} ({faculty.code})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Department Name
                            </label>

                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                minLength={2}
                                maxLength={150}
                                placeholder="e.g. Computer Science"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Department Code
                            </label>

                            <input
                                type="text"
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                required
                                minLength={2}
                                maxLength={20}
                                placeholder="e.g. CSC"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm uppercase outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                            <button
                                type="submit"
                                disabled={loading || !facultyId}
                                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {loading
                                    ? "Saving..."
                                    : editingId
                                        ? "Update Department"
                                        : "Create Department"}
                            </button>

                            <button
                                type="button"
                                onClick={resetForm}
                                className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-medium text-gray-700">
                    Showing {filteredDepartments.length} of {departments.length} department{departments.length === 1 ? "" : "s"}
                </p>

                <div className="flex flex-col gap-3 sm:flex-row">
                    <div>
                        <label htmlFor="faculty-filter" className="sr-only">
                            Filter by faculty
                        </label>
                        <select
                            id="faculty-filter"
                            value={selectedFacultyId}
                            onChange={(e) => setSelectedFacultyId(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-56"
                        >
                            <option value="all">All faculties</option>
                            {faculties.map((faculty) => (
                                <option key={faculty.id} value={faculty.id}>
                                    {faculty.name} ({faculty.code})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="relative w-full sm:w-64">
                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search departments..."
                            className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>
                </div>
            </div>

            {filteredDepartments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
                    <Building2
                        size={36}
                        className="mx-auto mb-3 text-gray-400"
                    />
                    <h3 className="font-semibold text-gray-900">
                        {departments.length === 0
                            ? "No departments yet"
                            : "No matching departments"}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                        {departments.length === 0
                            ? "Create your first department to get started."
                            : "Try another faculty or adjust your search."}
                    </p>
                </div>
            ) : (
                <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Department</th>
                                    <th className="px-6 py-4 font-semibold">Code</th>
                                    <th className="px-6 py-4 font-semibold">Faculty</th>
                                    {canManage && (
                                        <th className="px-6 py-4 text-right font-semibold">
                                            Actions
                                        </th>
                                    )}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {filteredDepartments.map((department) => (
                                    <tr key={department.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 font-medium text-gray-900">
                                            {department.name}
                                        </td>

                                        <td className="px-6 py-4">
                                            <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                                                {department.code}
                                            </span>
                                        </td>

                                        <td className="px-6 py-4 text-gray-600">
                                            {department.faculty.name}
                                        </td>

                                        {canManage && (
                                            <td className="px-6 py-4">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditForm(department)}
                                                        title="Edit department"
                                                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(department.id)}
                                                        disabled={deletingId === department.id}
                                                        title="Delete department"
                                                        className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
