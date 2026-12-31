
"use client";

import { useCallback, useEffect, useState } from "react";
import {
    Plus,
    Pencil,
    Trash2,
    X,
    Loader2,
    ClipboardList,
    GripVertical,
} from "lucide-react";

interface Requirement {
    id: string;
    name: string;
    description: string | null;
    type: string;
    isRequired: boolean;
    options: string[] | null;
    sortOrder: number;
    isActive: boolean;
}

interface Props {
    slug: string;
    programmeId: string;
    programmeName: string;
    programmeCode: string;
    qualification: string;
    canManage: boolean;
}

const requirementTypes = [
    { value: "TEXT", label: "Text Response" },
    { value: "NUMBER", label: "Number" },
    { value: "DATE", label: "Date" },
    { value: "SELECT", label: "Single Selection" },
    { value: "MULTI_SELECT", label: "Multiple Selection" },
    { value: "CHECKBOX", label: "Checkbox" },
    { value: "FILE", label: "File Upload" },
    { value: "MULTIPLE_FILES", label: "Multiple File Uploads" },
];

const initialForm = {
    name: "",
    description: "",
    type: "TEXT",
    isRequired: true,
    options: "",
    sortOrder: 0,
};

export default function ProgrammeRequirementsManagement({
    slug,
    programmeId,
    programmeName,
    programmeCode,
    qualification,
    canManage,
}: Props) {
    const [requirements, setRequirements] = useState<Requirement[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingRequirement, setEditingRequirement] =
        useState<Requirement | null>(null);
    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const apiUrl = `/api/institutions/${encodeURIComponent(slug)}/programme-requirements`;

    const loadRequirements = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await fetch(
                `${apiUrl}?programmeId=${encodeURIComponent(programmeId)}`
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "Unable to load requirements."
                );
            }

            setRequirements(result.requirements || []);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load requirements."
            );
        } finally {
            setLoading(false);
        }
    }, [apiUrl, programmeId]);

    useEffect(() => {
        loadRequirements();
    }, [loadRequirements]);

    function openCreateForm() {
        setEditingRequirement(null);
        setForm({
            ...initialForm,
            sortOrder: requirements.length + 1,
        });
        setError("");
        setMessage("");
        setShowForm(true);
    }

    function openEditForm(requirement: Requirement) {
        setEditingRequirement(requirement);

        setForm({
            name: requirement.name,
            description: requirement.description || "",
            type: requirement.type,
            isRequired: requirement.isRequired,
            options: Array.isArray(requirement.options)
                ? requirement.options.join("\n")
                : "",
            sortOrder: requirement.sortOrder,
        });

        setError("");
        setMessage("");
        setShowForm(true);
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setSaving(true);
        setError("");
        setMessage("");

        const needsOptions =
            form.type === "SELECT" || form.type === "MULTI_SELECT";

        const options = form.options
            .split("\n")
            .map((option) => option.trim())
            .filter(Boolean);

        if (needsOptions && options.length === 0) {
            setError("Please enter at least one selection option.");
            setSaving(false);
            return;
        }

        const payload = {
            ...form,
            options: needsOptions ? options : undefined,
            ...(editingRequirement
                ? { id: editingRequirement.id }
                : { programmeId }),
        };

        try {
            const response = await fetch(apiUrl, {
                method: editingRequirement ? "PATCH" : "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "Unable to save requirement."
                );
            }

            setMessage(result.message);
            setShowForm(false);
            setEditingRequirement(null);
            setForm(initialForm);

            await loadRequirements();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to save requirement."
            );
        } finally {
            setSaving(false);
        }
    }

    async function handleDeactivate(requirement: Requirement) {
        const confirmed = window.confirm(
            `Are you sure you want to deactivate "${requirement.name}"?`
        );

        if (!confirmed) return;

        setError("");
        setMessage("");

        try {
            const response = await fetch(
                `${apiUrl}?id=${encodeURIComponent(requirement.id)}`,
                { method: "DELETE" }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "Unable to deactivate requirement."
                );
            }

            setMessage(result.message);
            await loadRequirements();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to deactivate requirement."
            );
        }
    }

    function getTypeLabel(type: string) {
        return (
            requirementTypes.find((item) => item.value === type)?.label ||
            type
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                        <ClipboardList size={17} />
                        Programme Admission Requirements
                    </div>

                    <h1 className="mt-2 text-2xl font-bold text-[#101D3A]">
                        {programmeName}
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        {programmeCode} · {qualification}
                    </p>
                </div>

                {canManage && (
                    <button
                        onClick={openCreateForm}
                        className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                    >
                        <Plus size={18} />
                        Add Requirement
                    </button>
                )}
            </div>

            {error && !showForm && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            {message && (
                <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                    {message}
                </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <p className="text-sm text-gray-500">
                        Total Requirements
                    </p>
                    <p className="mt-2 text-2xl font-bold text-[#101D3A]">
                        {requirements.length}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <p className="text-sm text-gray-500">
                        Mandatory Requirements
                    </p>
                    <p className="mt-2 text-2xl font-bold text-[#101D3A]">
                        {requirements.filter((item) => item.isRequired).length}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <p className="text-sm text-gray-500">
                        Optional Requirements
                    </p>
                    <p className="mt-2 text-2xl font-bold text-[#101D3A]">
                        {requirements.filter((item) => !item.isRequired).length}
                    </p>
                </div>
            </div>

            {showForm && (
                <div className="rounded-xl border border-gray-200 bg-white p-6">
                    <div className="mb-6 flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-[#101D3A]">
                            {editingRequirement
                                ? "Edit Requirement"
                                : "Add Admission Requirement"}
                        </h2>

                        <button
                            onClick={() => setShowForm(false)}
                            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {error && (
                        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Requirement Name *
                            </label>
                            <input
                                value={form.name}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        name: e.target.value,
                                    })
                                }
                                required
                                minLength={2}
                                maxLength={200}
                                placeholder="e.g. Bachelor's Degree Certificate"
                                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Description / Instructions
                            </label>
                            <textarea
                                value={form.description}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        description: e.target.value,
                                    })
                                }
                                rows={3}
                                maxLength={2000}
                                placeholder="Explain what the applicant needs to provide."
                                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                            />
                        </div>

                        <div className="grid gap-5 md:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Requirement Type *
                                </label>
                                <select
                                    value={form.type}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            type: e.target.value,
                                            options: "",
                                        })
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                                >
                                    {requirementTypes.map((type) => (
                                        <option
                                            key={type.value}
                                            value={type.value}
                                        >
                                            {type.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Display Order
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    value={form.sortOrder}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            sortOrder: Number(e.target.value),
                                        })
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                                />
                            </div>
                        </div>

                        {(form.type === "SELECT" ||
                            form.type === "MULTI_SELECT") && (
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-gray-700">
                                        Selection Options *
                                    </label>
                                    <textarea
                                        value={form.options}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                options: e.target.value,
                                            })
                                        }
                                        rows={5}
                                        placeholder={
                                            "Second Class Upper\nSecond Class Lower\nFirst Class\nThird Class"
                                        }
                                        className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                                    />
                                    <p className="mt-1 text-xs text-gray-500">
                                        Enter one option per line.
                                    </p>
                                </div>
                            )}

                        <label className="flex items-center gap-3 text-sm text-gray-700">
                            <input
                                type="checkbox"
                                checked={form.isRequired}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        isRequired: e.target.checked,
                                    })
                                }
                                className="h-4 w-4 rounded border-gray-300 text-blue-600"
                            />
                            This is a mandatory admission requirement.
                        </label>

                        <div className="flex flex-wrap gap-3 border-t pt-5">
                            <button
                                type="submit"
                                disabled={saving}
                                className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                            >
                                {saving ? (
                                    <Loader2
                                        size={17}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Plus size={17} />
                                )}
                                {saving
                                    ? "Saving..."
                                    : editingRequirement
                                        ? "Update Requirement"
                                        : "Save Requirement"}
                            </button>

                            <button
                                type="button"
                                onClick={() => setShowForm(false)}
                                className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <div className="border-b border-gray-200 px-6 py-4">
                    <h2 className="font-semibold text-gray-900">
                        Configured Requirements
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Requirements applicants must satisfy when applying
                        for this programme.
                    </p>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center gap-2 p-12 text-gray-500">
                        <Loader2 size={20} className="animate-spin" />
                        Loading requirements...
                    </div>
                ) : requirements.length === 0 ? (
                    <div className="p-12 text-center">
                        <ClipboardList
                            size={40}
                            className="mx-auto text-gray-300"
                        />
                        <h3 className="mt-4 font-semibold text-gray-900">
                            No requirements configured
                        </h3>
                        <p className="mt-2 text-sm text-gray-500">
                            Add admission requirements for this programme.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {requirements.map((requirement, index) => (
                            <div
                                key={requirement.id}
                                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                            >
                                <div className="flex min-w-0 gap-3">
                                    <div className="mt-1 text-gray-400">
                                        <GripVertical size={18} />
                                    </div>

                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-sm font-semibold text-gray-400">
                                                {index + 1}.
                                            </span>
                                            <h3 className="font-semibold text-gray-900">
                                                {requirement.name}
                                            </h3>

                                            <span
                                                className={`rounded-full px-2.5 py-1 text-xs font-medium ${requirement.isRequired
                                                        ? "bg-red-50 text-red-700"
                                                        : "bg-gray-100 text-gray-600"
                                                    }`}
                                            >
                                                {requirement.isRequired
                                                    ? "Mandatory"
                                                    : "Optional"}
                                            </span>
                                        </div>

                                        {requirement.description && (
                                            <p className="mt-1 text-sm text-gray-500">
                                                {requirement.description}
                                            </p>
                                        )}

                                        <p className="mt-2 text-xs text-blue-600">
                                            {getTypeLabel(requirement.type)}
                                        </p>

                                        {requirement.options &&
                                            requirement.options.length > 0 && (
                                                <p className="mt-1 text-xs text-gray-500">
                                                    Options:{" "}
                                                    {requirement.options.join(
                                                        ", "
                                                    )}
                                                </p>
                                            )}
                                    </div>
                                </div>

                                {canManage && (
                                    <div className="flex shrink-0 items-center gap-2">
                                        <button
                                            onClick={() =>
                                                openEditForm(requirement)
                                            }
                                            title="Edit requirement"
                                            className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                                        >
                                            <Pencil size={17} />
                                        </button>

                                        <button
                                            onClick={() =>
                                                handleDeactivate(requirement)
                                            }
                                            title="Deactivate requirement"
                                            className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                                        >
                                            <Trash2 size={17} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
