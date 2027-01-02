
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Settings2, Save } from "lucide-react";

interface StudentStatusManagerProps {
    slug: string;
    studentId: string;
    currentStatus: string;
}

const statuses = [
    { value: "ACTIVE", label: "Active" },
    { value: "DEFERRED", label: "Deferred" },
    { value: "SUSPENDED", label: "Suspended" },
    { value: "WITHDRAWN", label: "Withdrawn" },
    { value: "GRADUATED", label: "Graduated" },
];

export default function StudentStatusManager({
    slug,
    studentId,
    currentStatus,
}: StudentStatusManagerProps) {
    const router = useRouter();

    const [status, setStatus] = useState(currentStatus);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    async function handleUpdate() {
        if (status === currentStatus) {
            setError("Please select a different status.");
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to change this student's status to ${status.replace("_", " ")}?`
        );

        if (!confirmed) return;

        setSaving(true);
        setError("");
        setMessage("");

        try {
            const response = await fetch(
                `/api/institutions/${slug}/students/${studentId}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ status }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to update student status.");
            }

            setMessage("Student status updated successfully.");
            router.refresh();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "An unexpected error occurred."
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
                <Settings2 className="text-blue-600" size={22} />
                <div>
                    <h2 className="text-lg font-semibold text-[#101D3A]">
                        Student Status Management
                    </h2>
                    <p className="text-sm text-gray-500">
                        Update the student's current academic status.
                    </p>
                </div>
            </div>

            {error && (
                <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {message && (
                <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                    {message}
                </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                        Student Status
                    </label>

                    <select
                        value={status}
                        onChange={(event) => {
                            setStatus(event.target.value);
                            setError("");
                            setMessage("");
                        }}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    >
                        {statuses.map((item) => (
                            <option key={item.value} value={item.value}>
                                {item.label}
                            </option>
                        ))}
                    </select>
                </div>

                <button
                    type="button"
                    onClick={handleUpdate}
                    disabled={saving || status === currentStatus}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Save size={17} />
                    {saving ? "Updating..." : "Update Status"}
                </button>
            </div>
        </div>
    );
}
