
"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import {
    Plus,
    Pencil,
    Trash2,
    X,
    GraduationCap,
    Search,
    Download,
    Upload,
    BookOpen,
    FileText,
} from "lucide-react";
import {
    escapeCsvCell,
    parseCsvRows,
    removeSpreadsheetTextPrefix,
} from "@/lib/csv";

interface Faculty {
    name: string;
    code: string;
}

interface Department {
    id: string;
    name: string;
    code: string;
    faculty: Faculty;
}

interface Programme {
    id: string;
    name: string;
    code: string;
    qualification: string;
    duration: string;
    studyMode: string;
    status: string;
    departmentId: string;
    department: Department;
}

interface ProgrammeManagementProps {
    slug: string;
    initialProgrammes: Programme[];
    departments: Department[];
    canManage: boolean;
}

const studyModes = [
    { value: "FULL_TIME", label: "Full-time" },
    { value: "PART_TIME", label: "Part-time" },
    { value: "DISTANCE", label: "Distance" },
    { value: "ONLINE", label: "Online" },
    { value: "HYBRID", label: "Hybrid" },
];

const programmeCsvColumns = [
    "faculty_code",
    "department_code",
    "programme_name",
    "programme_code",
    "qualification",
    "duration",
    "study_mode",
];
const maxCsvFileSize = 2 * 1024 * 1024;
const maxCsvRows = 500;

interface ProgrammeImport {
    rowNumber: number;
    departmentId: string;
    name: string;
    code: string;
    qualification: string;
    duration: string;
    studyMode: string;
}

type ProgrammeImportResult =
    | { rowNumber: number; programme: Programme }
    | { rowNumber: number; error: string };

interface ProgrammeApiResponse {
    programme?: Programme;
    error?: string;
    message?: string;
}

function getProgrammeImportValidationError(
    programme: Omit<ProgrammeImport, "rowNumber" | "departmentId">
): string | null {
    if (programme.name.length < 2 || programme.name.length > 200) {
        return "Programme name must be between 2 and 200 characters.";
    }

    if (
        programme.code.length < 2 ||
        programme.code.length > 30 ||
        !/^[a-zA-Z0-9_-]+$/.test(programme.code)
    ) {
        return "Programme code must be 2-30 letters, numbers, underscores or hyphens.";
    }

    if (
        programme.qualification.length < 2 ||
        programme.qualification.length > 150
    ) {
        return "Qualification must be between 2 and 150 characters.";
    }

    if (programme.duration.length < 1 || programme.duration.length > 50) {
        return "Duration must be between 1 and 50 characters.";
    }

    if (!studyModes.some((mode) => mode.value === programme.studyMode)) {
        return "Study mode must be FULL_TIME, PART_TIME, DISTANCE, ONLINE or HYBRID.";
    }

    return null;
}

function departmentCodeKey(facultyCode: string, departmentCode: string): string {
    return `${facultyCode.trim().toUpperCase()}\u0000${departmentCode.trim().toUpperCase()}`;
}

function downloadProgrammeTemplate(departments: Department[]) {
    const rows = [
        programmeCsvColumns,
        ...departments.map((department) => [
            department.faculty.code,
            department.code,
            "",
            "",
            "",
            "",
            "",
        ]),
    ];
    const csv = `${rows
        .map((row) => row.map(escapeCsvCell).join(","))
        .join("\r\n")}\r\n`;
    const blob = new Blob([`\uFEFF${csv}`], {
        type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "programme-upload-template.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

export default function ProgrammeManagement({
    slug,
    initialProgrammes,
    departments,
    canManage,
}: ProgrammeManagementProps) {
    const [programmes, setProgrammes] = useState(initialProgrammes);
    const [search, setSearch] = useState("");
    const [selectedDepartmentId, setSelectedDepartmentId] = useState("all");
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const [name, setName] = useState("");
    const [code, setCode] = useState("");
    const [qualification, setQualification] = useState("");
    const [duration, setDuration] = useState("");
    const [studyMode, setStudyMode] = useState("FULL_TIME");
    const [departmentId, setDepartmentId] = useState("");

    const [loading, setLoading] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [importing, setImporting] = useState(false);
    const [importStatus, setImportStatus] = useState("");
    const [importError, setImportError] = useState("");
    const [importRowErrors, setImportRowErrors] = useState<string[]>([]);
    const uploadInputRef = useRef<HTMLInputElement>(null);

    const apiUrl = `/api/institutions/${slug}/programmes`;

    const filteredProgrammes = programmes.filter((programme) => {
        const query = search.toLowerCase();

        return (
            (selectedDepartmentId === "all" ||
                programme.departmentId === selectedDepartmentId) &&
            (programme.name.toLowerCase().includes(query) ||
                programme.code.toLowerCase().includes(query) ||
                programme.qualification.toLowerCase().includes(query) ||
                programme.department.name.toLowerCase().includes(query) ||
                programme.department.faculty.name.toLowerCase().includes(query))
        );
    });

    function resetForm() {
        setName("");
        setCode("");
        setQualification("");
        setDuration("");
        setStudyMode("FULL_TIME");
        setDepartmentId("");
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
        setQualification("");
        setDuration("");
        setStudyMode("FULL_TIME");
        setDepartmentId(departments[0]?.id ?? "");
        setShowForm(true);
    }

    function openEditForm(programme: Programme) {
        setMessage("");
        setError("");
        setEditingId(programme.id);
        setName(programme.name);
        setCode(programme.code);
        setQualification(programme.qualification);
        setDuration(programme.duration);
        setStudyMode(programme.studyMode);
        setDepartmentId(programme.departmentId);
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
                qualification,
                duration,
                studyMode,
                departmentId,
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
                throw new Error(
                    data.error || data.message || "Unable to save programme."
                );
            }

            const savedProgramme: Programme = data.programme;

            if (editingId) {
                setProgrammes((current) =>
                    current
                        .map((programme) =>
                            programme.id === editingId ? savedProgramme : programme
                        )
                        .sort((a, b) => a.name.localeCompare(b.name))
                );

                setMessage("Programme updated successfully.");
            } else {
                setProgrammes((current) =>
                    [...current, savedProgramme].sort((a, b) =>
                        a.name.localeCompare(b.name)
                    )
                );

                setMessage("Programme created successfully.");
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
                throw new Error("The CSV must include a header and at least one programme row.");
            }

            const headers = rows[0].map((header) => header.trim().toLowerCase());

            if (new Set(headers).size !== headers.length) {
                throw new Error("The CSV contains duplicate column names.");
            }

            const missingColumns = programmeCsvColumns.filter(
                (column) => !headers.includes(column)
            );

            if (missingColumns.length > 0) {
                throw new Error(
                    `Missing required columns: ${missingColumns.join(", ")}.`
                );
            }

            const dataRows = rows.slice(1);

            if (dataRows.length > maxCsvRows) {
                throw new Error(`Upload no more than ${maxCsvRows} programme rows at a time.`);
            }

            const columnIndexes = new Map(
                headers.map((header, index) => [header, index])
            );
            const departmentsByCode = new Map<string, Department[]>();

            for (const department of departments) {
                const key = departmentCodeKey(
                    department.faculty.code,
                    department.code
                );
                const matches = departmentsByCode.get(key) ?? [];
                matches.push(department);
                departmentsByCode.set(key, matches);
            }

            const imports: ProgrammeImport[] = [];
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
                    const columnIndex = columnIndexes.get(column);
                    return columnIndex === undefined
                        ? ""
                        : (cells[columnIndex] ?? "").trim();
                }

                const facultyCode = removeSpreadsheetTextPrefix(
                    getCell("faculty_code")
                ).toUpperCase();
                const departmentCode = removeSpreadsheetTextPrefix(
                    getCell("department_code")
                ).toUpperCase();

                if (!facultyCode || !departmentCode) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: faculty_code and department_code are required.`
                    );
                    return;
                }

                const programme = {
                    name: getCell("programme_name"),
                    code: getCell("programme_code"),
                    qualification: getCell("qualification"),
                    duration: getCell("duration"),
                    studyMode: getCell("study_mode").toUpperCase(),
                };
                const validationError =
                    getProgrammeImportValidationError(programme);

                if (validationError) {
                    rowErrors.push(`CSV row ${rowNumber}: ${validationError}`);
                    return;
                }

                const departmentMatches = departmentsByCode.get(
                    departmentCodeKey(facultyCode, departmentCode)
                );

                if (!departmentMatches || departmentMatches.length === 0) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: no department matches faculty code "${facultyCode}" and department code "${departmentCode}".`
                    );
                    return;
                }

                if (departmentMatches.length > 1) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: the faculty and department codes do not identify a unique department.`
                    );
                    return;
                }

                imports.push({
                    rowNumber,
                    departmentId: departmentMatches[0].id,
                    ...programme,
                });
            });

            const createdProgrammes: Programme[] = [];
            const batchSize = 5;

            for (let offset = 0; offset < imports.length; offset += batchSize) {
                const batch = imports.slice(offset, offset + batchSize);
                const end = Math.min(offset + batch.length, imports.length);
                setImportStatus(
                    `Uploading programme rows ${offset + 1}-${end} of ${imports.length}...`
                );

                const results = await Promise.all(
                    batch.map(
                        async (programme): Promise<ProgrammeImportResult> => {
                            try {
                                const response = await fetch(apiUrl, {
                                    method: "POST",
                                    headers: {
                                        "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({
                                        departmentId: programme.departmentId,
                                        name: programme.name,
                                        code: programme.code,
                                        qualification: programme.qualification,
                                        duration: programme.duration,
                                        studyMode: programme.studyMode,
                                    }),
                                });
                                const result =
                                    (await response.json()) as ProgrammeApiResponse;

                                if (!response.ok) {
                                    return {
                                        rowNumber: programme.rowNumber,
                                        error:
                                            result.error ||
                                            result.message ||
                                            "Unable to import programme.",
                                    };
                                }

                                if (!result.programme) {
                                    return {
                                        rowNumber: programme.rowNumber,
                                        error: "The server returned an invalid response.",
                                    };
                                }

                                return {
                                    rowNumber: programme.rowNumber,
                                    programme: result.programme,
                                };
                            } catch (uploadError) {
                                return {
                                    rowNumber: programme.rowNumber,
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
                    if ("programme" in result) {
                        createdProgrammes.push(result.programme);
                    } else {
                        rowErrors.push(
                            `CSV row ${result.rowNumber}: ${result.error}`
                        );
                    }
                }
            }

            if (createdProgrammes.length > 0) {
                setProgrammes((current) =>
                    [...current, ...createdProgrammes].sort((a, b) =>
                        a.name.localeCompare(b.name)
                    )
                );
            }

            setImportRowErrors(rowErrors);
            setImportStatus(
                `Imported ${createdProgrammes.length} programme${createdProgrammes.length === 1 ? "" : "s"}; ${rowErrors.length} row${rowErrors.length === 1 ? "" : "s"} failed.`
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
            "Are you sure you want to delete this programme?"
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
                throw new Error(
                    data.error || data.message || "Unable to delete programme."
                );
            }

            setProgrammes((current) =>
                current.filter((programme) => programme.id !== id)
            );

            setMessage("Programme deleted successfully.");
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
                        Academic Programmes
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Manage the academic programmes offered by your institution.
                    </p>
                </div>

                {canManage && (
                    <div className="flex flex-col gap-2 sm:items-end">
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={openCreateForm}
                                disabled={departments.length === 0 || importing || loading}
                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Plus size={18} />
                                Add Programme
                            </button>

                            <button
                                type="button"
                                onClick={() => downloadProgrammeTemplate(departments)}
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
                                disabled={
                                    departments.length === 0 ||
                                    importing ||
                                    loading ||
                                    deletingId !== null
                                }
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Upload size={18} />
                                {importing ? "Uploading..." : "Bulk Upload CSV"}
                            </button>
                        </div>
                        <p className="max-w-xl text-xs text-gray-500">
                            Upload one programme per row (up to 500). Study mode must be FULL_TIME, PART_TIME, DISTANCE, ONLINE or HYBRID. Valid rows save even if others fail.
                        </p>
                    </div>
                )}
            </div>

            {importStatus && (
                <div
                    role="status"
                    className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800"
                >
                    {importStatus}
                </div>
            )}

            {importError && (
                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                    {importError}
                </div>
            )}

            {importRowErrors.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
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
                <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                    {message}
                </div>
            )}

            {error && !showForm && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {departments.length === 0 && (
                <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
                    No departments are available. Create a department before adding programmes.
                </div>
            )}

            {showForm && (
                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-5 flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-gray-900">
                            {editingId ? "Edit Programme" : "Create Programme"}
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
                                Department
                            </label>

                            <select
                                value={departmentId}
                                onChange={(e) => setDepartmentId(e.target.value)}
                                required
                                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="">Select department</option>
                                {departments.map((department) => (
                                    <option key={department.id} value={department.id}>
                                        {department.name} ({department.faculty.name})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Programme Name
                            </label>

                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                minLength={2}
                                maxLength={200}
                                placeholder="e.g. BSc Computer Science"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Programme Code
                                </label>

                                <input
                                    type="text"
                                    value={code}
                                    onChange={(e) => setCode(e.target.value)}
                                    required
                                    minLength={2}
                                    maxLength={30}
                                    placeholder="e.g. BSC-CS"
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm uppercase outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Qualification / Award
                                </label>

                                <input
                                    type="text"
                                    value={qualification}
                                    onChange={(e) => setQualification(e.target.value)}
                                    required
                                    minLength={2}
                                    maxLength={150}
                                    placeholder="e.g. Bachelor of Science"
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Programme Duration
                                </label>

                                <input
                                    type="text"
                                    value={duration}
                                    onChange={(e) => setDuration(e.target.value)}
                                    required
                                    maxLength={50}
                                    placeholder="e.g. 4 Years"
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Mode of Study
                                </label>

                                <select
                                    value={studyMode}
                                    onChange={(e) => setStudyMode(e.target.value)}
                                    required
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                >
                                    {studyModes.map((mode) => (
                                        <option key={mode.value} value={mode.value}>
                                            {mode.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                            <button
                                type="submit"
                                disabled={loading || importing || !departmentId}
                                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {loading
                                    ? "Saving..."
                                    : editingId
                                        ? "Update Programme"
                                        : "Create Programme"}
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

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-medium text-gray-700">
                    Showing {filteredProgrammes.length} of {programmes.length} programme{programmes.length === 1 ? "" : "s"}
                </p>

                <div className="flex flex-col gap-3 sm:flex-row">
                    <div>
                        <label htmlFor="department-filter" className="sr-only">
                            Filter programmes by department
                        </label>
                        <select
                            id="department-filter"
                            value={selectedDepartmentId}
                            onChange={(event) =>
                                setSelectedDepartmentId(event.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-64"
                        >
                            <option value="all">All departments</option>
                            {departments.map((department) => (
                                <option key={department.id} value={department.id}>
                                    {department.name} ({department.faculty.name})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="relative w-full sm:max-w-xs">
                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search programmes..."
                            className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>
                </div>
            </div>

            {filteredProgrammes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
                    <GraduationCap
                        size={36}
                        className="mx-auto mb-3 text-gray-400"
                    />

                    <h3 className="font-semibold text-gray-900">
                        {programmes.length === 0
                            ? "No programmes yet"
                            : "No matching programmes"}
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                        {programmes.length === 0
                            ? "Create your first academic programme to get started."
                            : "Try a different department or search term."}
                    </p>
                </div>
            ) : (
                <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                                <tr>
                                    <th className="px-5 py-4 font-semibold">Programme</th>
                                    <th className="px-5 py-4 font-semibold">Code</th>
                                    <th className="px-5 py-4 font-semibold">Department</th>
                                    <th className="px-5 py-4 font-semibold">Qualification</th>
                                    <th className="px-5 py-4 font-semibold">Duration</th>
                                    <th className="px-5 py-4 font-semibold">Study Mode</th>

                                    {canManage && (
                                        <th className="px-5 py-4 text-right font-semibold">
                                            Actions
                                        </th>
                                    )}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {filteredProgrammes.map((programme) => (
                                    <tr key={programme.id} className="hover:bg-gray-50">
                                        <td className="px-5 py-4 font-medium text-gray-900">
                                            {programme.name}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                                                {programme.code}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4 text-gray-600">
                                            {programme.department.name}
                                        </td>

                                        <td className="px-5 py-4 text-gray-600">
                                            {programme.qualification}
                                        </td>

                                        <td className="px-5 py-4 text-gray-600">
                                            {programme.duration}
                                        </td>

                                        <td className="px-5 py-4 text-gray-600">
                                            {studyModes.find(
                                                (mode) => mode.value === programme.studyMode
                                            )?.label ?? programme.studyMode}
                                        </td>

                                        {canManage && (
                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-2">

                                                    <Link
                                                        href={`/institution/${slug}/programmes/${programme.id}/curriculum`}
                                                        title="Manage curriculum"
                                                        className="rounded-lg p-2 text-green-600 hover:bg-green-50"
                                                    >
                                                        <BookOpen size={17} />
                                                    </Link>
                                                    <Link
                                                        href={`/institution/${slug}/programmes/${programme.id}/requirements`}
                                                        title="Manage admission requirements"
                                                        className="rounded-lg p-2 text-purple-600 hover:bg-purple-50"
                                                    >
                                                        <FileText size={17} />
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditForm(programme)}
                                                        title="Edit programme"
                                                        disabled={importing}
                                                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(programme.id)}
                                                        disabled={deletingId === programme.id || importing}
                                                        title="Delete programme"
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
