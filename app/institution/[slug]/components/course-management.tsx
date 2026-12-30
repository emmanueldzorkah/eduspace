
"use client";

import { useRef, useState } from "react";
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    BookOpen,
    X,
    Download,
    Upload,
} from "lucide-react";
import { parseCsvRows } from "@/lib/csv";

interface Course {
    id: string;
    code: string;
    title: string;
    description: string | null;
    creditHours: number;
    status: "ACTIVE" | "INACTIVE" | "ARCHIVED";
}

interface CourseManagementProps {
    slug: string;
    initialCourses: Course[];
    canManage: boolean;
}

const emptyForm = {
    code: "",
    title: "",
    description: "",
    creditHours: "3",
    status: "ACTIVE" as Course["status"],
};

const courseCsvColumns = ["code", "title", "description", "creditHours", "status"];
const maxCsvFileSize = 2 * 1024 * 1024;
const maxCsvRows = 500;

interface CourseImport {
    rowNumber: number;
    code: string;
    title: string;
    description: string | null;
    creditHours: number;
    status: Course["status"];
}

type CourseImportResult =
    | { rowNumber: number; course: Course }
    | { rowNumber: number; error: string };

interface CourseApiResponse {
    course?: Course;
    message?: string;
}

function isCourseStatus(value: string): value is Course["status"] {
    return value === "ACTIVE" || value === "INACTIVE" || value === "ARCHIVED";
}

function downloadCourseTemplate() {
    const blob = new Blob([`\uFEFF${courseCsvColumns.join(",")}\r\n`], {
        type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "course-upload-template.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

export default function CourseManagement({
    slug,
    initialCourses,
    canManage,
}: CourseManagementProps) {
    const [courses, setCourses] = useState(initialCourses);
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState(emptyForm);
    const [loading, setLoading] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [importing, setImporting] = useState(false);
    const [importStatus, setImportStatus] = useState("");
    const [importError, setImportError] = useState("");
    const [importRowErrors, setImportRowErrors] = useState<string[]>([]);
    const uploadInputRef = useRef<HTMLInputElement>(null);

    const apiUrl = `/api/institutions/${slug}/courses`;

    const filteredCourses = courses.filter((course) =>
        `${course.code} ${course.title}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    function openCreateForm() {
        setEditingId(null);
        setForm(emptyForm);
        setMessage("");
        setError("");
        setShowForm(true);
    }

    function openEditForm(course: Course) {
        setEditingId(course.id);
        setForm({
            code: course.code,
            title: course.title,
            description: course.description || "",
            creditHours: String(course.creditHours),
            status: course.status,
        });
        setMessage("");
        setError("");
        setShowForm(true);
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);
        setError("");
        setMessage("");

        try {
            const response = await fetch(apiUrl, {
                method: editingId ? "PATCH" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...(editingId ? { id: editingId } : {}),
                    code: form.code,
                    title: form.title,
                    description: form.description || null,
                    creditHours: Number(form.creditHours),
                    status: form.status,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to save course.");
            }

            if (editingId) {
                setCourses((previous) =>
                    previous.map((course) =>
                        course.id === editingId ? data.course : course
                    )
                );
            } else {
                setCourses((previous) => [...previous, data.course]);
            }

            setShowForm(false);
            setForm(emptyForm);
            setEditingId(null);
            setMessage(data.message);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    }

    async function handleBulkUpload(
        event: React.ChangeEvent<HTMLInputElement>
    ) {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";

        if (!file) {
            return;
        }

        setImportStatus("");
        setImportError("");
        setImportRowErrors([]);
        setMessage("");
        setError("");

        if (!file.name.toLowerCase().endsWith(".csv")) {
            setImportError("Choose a CSV file.");
            return;
        }

        if (file.size > maxCsvFileSize) {
            setImportError("The CSV file must be 2 MB or smaller.");
            return;
        }

        setImporting(true);

        try {
            const rows = parseCsvRows(await file.text());

            if (rows.length < 2) {
                throw new Error(
                    "The CSV must include a header and at least one course row."
                );
            }

            const headers = rows[0].map((header) => header.trim().toLowerCase());

            if (new Set(headers).size !== headers.length) {
                throw new Error("The CSV contains duplicate column names.");
            }

            const missingColumns = courseCsvColumns.filter(
                (column) => !headers.includes(column.toLowerCase())
            );

            if (missingColumns.length > 0) {
                throw new Error(
                    `Missing required columns: ${missingColumns.join(", ")}.`
                );
            }

            const dataRows = rows.slice(1);

            if (dataRows.length > maxCsvRows) {
                throw new Error(
                    `Upload no more than ${maxCsvRows} course rows at a time.`
                );
            }

            const columnIndexes = new Map(
                headers.map((header, index) => [header, index])
            );
            const imports: CourseImport[] = [];
            const rowErrors: string[] = [];

            dataRows.forEach((cells, index) => {
                const rowNumber = index + 2;

                if (cells.length > headers.length) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: contains more values than the header.`
                    );
                    return;
                }

                function getCell(column: string): string {
                    const columnIndex = columnIndexes.get(column.toLowerCase());
                    return columnIndex === undefined
                        ? ""
                        : (cells[columnIndex] ?? "").trim();
                }

                const code = getCell("code").toUpperCase();
                const title = getCell("title");
                const description = getCell("description");
                const creditHoursValue = getCell("creditHours");
                const creditHours = Number(creditHoursValue);
                const statusValue = getCell("status").toUpperCase() || "ACTIVE";

                if (code.length < 2 || code.length > 30) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: course code must be between 2 and 30 characters.`
                    );
                    return;
                }

                if (title.length < 2 || title.length > 200) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: course title must be between 2 and 200 characters.`
                    );
                    return;
                }

                if (description.length > 5000) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: description must be 5,000 characters or fewer.`
                    );
                    return;
                }

                if (
                    !Number.isInteger(creditHours) ||
                    creditHours < 1 ||
                    creditHours > 30
                ) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: creditHours must be a whole number from 1 to 30.`
                    );
                    return;
                }

                if (!isCourseStatus(statusValue)) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: status must be ACTIVE, INACTIVE or ARCHIVED.`
                    );
                    return;
                }

                imports.push({
                    rowNumber,
                    code,
                    title,
                    description: description || null,
                    creditHours,
                    status: statusValue,
                });
            });

            const createdCourses: Course[] = [];
            const batchSize = 5;

            for (let offset = 0; offset < imports.length; offset += batchSize) {
                const batch = imports.slice(offset, offset + batchSize);
                const end = Math.min(offset + batch.length, imports.length);
                setImportStatus(
                    `Uploading course rows ${offset + 1}-${end} of ${imports.length}...`
                );

                const results = await Promise.all(
                    batch.map(
                        async (course): Promise<CourseImportResult> => {
                            try {
                                const response = await fetch(apiUrl, {
                                    method: "POST",
                                    headers: {
                                        "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({
                                        code: course.code,
                                        title: course.title,
                                        description: course.description,
                                        creditHours: course.creditHours,
                                        status: course.status,
                                    }),
                                });
                                const result =
                                    (await response.json()) as CourseApiResponse;

                                if (!response.ok) {
                                    return {
                                        rowNumber: course.rowNumber,
                                        error:
                                            result.message ||
                                            "Unable to import course.",
                                    };
                                }

                                if (!result.course) {
                                    return {
                                        rowNumber: course.rowNumber,
                                        error: "The server returned an invalid response.",
                                    };
                                }

                                return {
                                    rowNumber: course.rowNumber,
                                    course: result.course,
                                };
                            } catch (uploadError) {
                                return {
                                    rowNumber: course.rowNumber,
                                    error:
                                        uploadError instanceof Error
                                            ? uploadError.message
                                            : "Unable to connect to the server.",
                                };
                            }
                        }
                    )
                );

                for (const result of results) {
                    if ("course" in result) {
                        createdCourses.push(result.course);
                    } else {
                        rowErrors.push(
                            `CSV row ${result.rowNumber}: ${result.error}`
                        );
                    }
                }
            }

            if (createdCourses.length > 0) {
                setCourses((previous) =>
                    [...previous, ...createdCourses].sort((a, b) =>
                        a.code.localeCompare(b.code)
                    )
                );
            }

            setImportRowErrors(rowErrors);
            setImportStatus(
                `Imported ${createdCourses.length} course${createdCourses.length === 1 ? "" : "s"}; ${rowErrors.length} row${rowErrors.length === 1 ? "" : "s"} failed.`
            );
        } catch (uploadError) {
            setImportError(
                uploadError instanceof Error
                    ? uploadError.message
                    : "Unable to process the CSV file."
            );
        } finally {
            setImporting(false);
        }
    }

    async function handleDelete(id: string) {
        const confirmed = window.confirm(
            "Are you sure you want to delete this course?"
        );

        if (!confirmed) return;

        setDeletingId(id);
        setError("");
        setMessage("");

        try {
            const response = await fetch(apiUrl, {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to delete course.");
            }

            setCourses((previous) =>
                previous.filter((course) => course.id !== id)
            );

            setMessage(data.message);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to delete course."
            );
        } finally {
            setDeletingId(null);
        }
    }

    const inputClass =
        "w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

    return (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Course Catalogue
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Create and manage your institution's courses.
                    </p>
                </div>

                {canManage && (
                    <div className="flex flex-col gap-2 sm:items-end">
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={openCreateForm}
                                disabled={importing || loading}
                                className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Plus size={18} />
                                Add Course
                            </button>

                            <button
                                type="button"
                                onClick={downloadCourseTemplate}
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                <Download size={18} />
                                Download Template
                            </button>

                            <input
                                ref={uploadInputRef}
                                type="file"
                                accept=".csv,text/csv"
                                className="sr-only"
                                onChange={handleBulkUpload}
                                disabled={importing || loading || deletingId !== null}
                            />
                            <button
                                type="button"
                                onClick={() => uploadInputRef.current?.click()}
                                disabled={importing || loading || deletingId !== null}
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Upload size={18} />
                                {importing ? "Uploading..." : "Bulk Upload CSV"}
                            </button>
                        </div>
                        <p className="max-w-xl text-xs text-gray-500">
                            Upload one course per CSV row (up to 500). Credit hours must be 1-30; status must be ACTIVE, INACTIVE or ARCHIVED. Valid rows save even if others fail.
                        </p>
                    </div>
                )}
            </div>

            {importStatus && (
                <div
                    role="status"
                    className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800"
                >
                    {importStatus}
                </div>
            )}

            {importError && (
                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                    {importError}
                </div>
            )}

            {importRowErrors.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    <p className="font-medium">Rows that could not be imported:</p>
                    <ul className="mt-2 list-inside list-disc space-y-1">
                        {importRowErrors.slice(0, 10).map((rowError, index) => (
                            <li key={`${index}-${rowError}`}>{rowError}</li>
                        ))}
                    </ul>
                    {importRowErrors.length > 10 && (
                        <p className="mt-2">
                            And {importRowErrors.length - 10} more row errors.
                        </p>
                    )}
                </div>
            )}

            {message && (
                <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
                    {message}
                </div>
            )}

            {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {showForm && (
                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-5 flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-gray-900">
                            {editingId ? "Edit Course" : "Add New Course"}
                        </h2>

                        <button
                            onClick={() => setShowForm(false)}
                            className="text-gray-500 hover:text-gray-800"
                            aria-label="Close form"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Course Code *
                                </label>
                                <input
                                    required
                                    maxLength={30}
                                    className={inputClass}
                                    placeholder="e.g. LAW 1513"
                                    value={form.code}
                                    onChange={(e) =>
                                        setForm({ ...form, code: e.target.value.toUpperCase() })
                                    }
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Course Title *
                                </label>
                                <input
                                    required
                                    maxLength={200}
                                    className={inputClass}
                                    placeholder="e.g. Ghana Legal System"
                                    value={form.title}
                                    onChange={(e) =>
                                        setForm({ ...form, title: e.target.value })
                                    }
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Credit Hours *
                                </label>
                                <input
                                    required
                                    type="number"
                                    min="1"
                                    max="30"
                                    className={inputClass}
                                    value={form.creditHours}
                                    onChange={(e) =>
                                        setForm({ ...form, creditHours: e.target.value })
                                    }
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Course Status
                                </label>
                                <select
                                    className={inputClass}
                                    value={form.status}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            status: e.target.value as Course["status"],
                                        })
                                    }
                                >
                                    <option value="ACTIVE">Active</option>
                                    <option value="INACTIVE">Inactive</option>
                                    <option value="ARCHIVED">Archived</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Course Description
                            </label>
                            <textarea
                                rows={4}
                                maxLength={5000}
                                className={inputClass}
                                placeholder="Enter a brief description of the course..."
                                value={form.description}
                                onChange={(e) =>
                                    setForm({ ...form, description: e.target.value })
                                }
                            />
                        </div>

                        <div className="flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setShowForm(false)}
                                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={loading || importing}
                                className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                                {loading
                                    ? "Saving..."
                                    : editingId
                                        ? "Update Course"
                                        : "Save Course"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-200 p-4">
                    <div className="relative max-w-md">
                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                            className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
                            placeholder="Search courses by code or title..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                            <tr>
                                <th className="px-5 py-3">Course</th>
                                <th className="px-5 py-3">Credit Hours</th>
                                <th className="px-5 py-3">Status</th>
                                {canManage && (
                                    <th className="px-5 py-3 text-right">Actions</th>
                                )}
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">
                            {filteredCourses.map((course) => (
                                <tr key={course.id} className="hover:bg-gray-50">
                                    <td className="px-5 py-4">
                                        <div className="font-semibold text-gray-900">
                                            {course.code}
                                        </div>
                                        <div className="mt-1 text-gray-500">
                                            {course.title}
                                        </div>
                                    </td>

                                    <td className="px-5 py-4 text-gray-700">
                                        {course.creditHours}
                                    </td>

                                    <td className="px-5 py-4">
                                        <span
                                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${course.status === "ACTIVE"
                                                    ? "bg-green-100 text-green-700"
                                                    : course.status === "INACTIVE"
                                                        ? "bg-yellow-100 text-yellow-700"
                                                        : "bg-gray-100 text-gray-600"
                                                }`}
                                        >
                                            {course.status}
                                        </span>
                                    </td>

                                    {canManage && (
                                        <td className="px-5 py-4">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditForm(course)}
                                                    className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                                                    title="Edit course"
                                                    disabled={importing}
                                                >
                                                    <Pencil size={17} />
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(course.id)}
                                                    className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                                                    title="Delete course"
                                                    disabled={importing || deletingId === course.id}
                                                >
                                                    <Trash2 size={17} />
                                                </button>
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            ))}

                            {filteredCourses.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={canManage ? 4 : 3}
                                        className="px-5 py-12 text-center"
                                    >
                                        <BookOpen
                                            size={32}
                                            className="mx-auto mb-3 text-gray-300"
                                        />
                                        <p className="font-medium text-gray-700">
                                            No courses found
                                        </p>
                                        <p className="mt-1 text-sm text-gray-500">
                                            Add a course or adjust your search.
                                        </p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="border-t border-gray-200 px-5 py-3 text-sm text-gray-500">
                    Total courses: {courses.length}
                </div>
            </div>
        </div>
    );
}
