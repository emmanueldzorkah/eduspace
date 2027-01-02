
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, ArrowLeft } from "lucide-react";

interface Programme {
    id: string;
    name: string;
    code: string;
    qualification: string;
}

interface StudentEditFormProps {
    slug: string;
    student: {
        id: string;
        studentNumber: string;
        programmeId: string;
        admissionDate: string;
        currentLevel: number;
    };
    programmes: Programme[];
}

export default function StudentEditForm({
    slug,
    student,
    programmes,
}: StudentEditFormProps) {
    const router = useRouter();

    const [studentNumber, setStudentNumber] = useState(student.studentNumber);
    const [programmeId, setProgrammeId] = useState(student.programmeId);
    const [admissionDate, setAdmissionDate] = useState(
        student.admissionDate.slice(0, 10)
    );
    const [currentLevel, setCurrentLevel] = useState(
        String(student.currentLevel)
    );

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setSaving(true);
        setError("");
        setMessage("");

        try {
            const response = await fetch(
                `/api/institutions/${slug}/students/${student.id}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        studentNumber,
                        programmeId,
                        admissionDate,
                        currentLevel: Number(currentLevel),
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to update student.");
            }

            setMessage("Student record updated successfully.");

            router.refresh();

            setTimeout(() => {
                router.push(`/institution/${slug}/students/${student.id}`);
            }, 800);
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
        <div className="max-w-3xl space-y-6">
            <button
                type="button"
                onClick={() =>
                    router.push(`/institution/${slug}/students/${student.id}`)
                }
                className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600"
            >
                <ArrowLeft size={17} />
                Back to Student Profile
            </button>

            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <h1 className="text-xl font-bold text-[#101D3A]">
                    Edit Student Record
                </h1>

                <p className="mt-1 text-sm text-gray-500">
                    Update the student's academic and admission details.
                </p>

                {error && (
                    <div className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {message && (
                    <div className="mt-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                        {message}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Student Number
                        </label>
                        <input
                            type="text"
                            required
                            value={studentNumber}
                            onChange={(event) =>
                                setStudentNumber(event.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Programme
                        </label>
                        <select
                            required
                            value={programmeId}
                            onChange={(event) =>
                                setProgrammeId(event.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        >
                            <option value="">Select programme</option>
                            {programmes.map((programme) => (
                                <option key={programme.id} value={programme.id}>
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
                            value={admissionDate}
                            onChange={(event) =>
                                setAdmissionDate(event.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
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
                            value={currentLevel}
                            onChange={(event) =>
                                setCurrentLevel(event.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        />
                    </div>

                    <div className="flex justify-end border-t border-gray-100 pt-5">
                        <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <Save size={17} />
                            {saving ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
