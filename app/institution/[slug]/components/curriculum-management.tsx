
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
    Plus,
    Pencil,
    Trash2,
    X,
    Search,
    BookOpen,
    Loader2,
    Download,
    Upload,
    Printer,
    History,
    Save,
    Eye,
} from "lucide-react";
import {
    escapeCsvCell,
    parseCsvRows,
    removeSpreadsheetTextPrefix,
} from "@/lib/csv";

interface Course {
    id: string;
    code: string;
    title: string;
    creditHours: number;
    status: string;
}

interface CurriculumItem {
    id: string;
    programmeId: string;
    courseId: string;
    level: number;
    periodSequence: number;
    category: "CORE" | "ELECTIVE" | "REQUIRED" | "OPTIONAL";
    isCompulsory: boolean;
    course: Course;
}

interface CurriculumManagementProps {
    slug: string;
    programmeId: string;
    calendarType: "SEMESTER" | "TRIMESTER";
    canManage: boolean;
    institutionName: string;
    programmeName: string;
}

interface CurriculumVersion {
    id: string;
    versionNumber: number;
    title: string;
    notes: string | null;
    createdByUserId: string;
    createdAt: string;
    _count: {
        courses: number;
    };
}

interface CurriculumVersionApiResponse {
    versions?: CurriculumVersion[];
    error?: string;
    message?: string;
    version?: CurriculumVersion;
}

const categories = [
    "CORE",
    "ELECTIVE",
    "REQUIRED",
    "OPTIONAL",
] as const;

const levels = [100, 200, 300, 400, 500, 600, 700, 800, 900];
const curriculumCsvColumns = [
    "course_code",
    "level",
    "period_sequence",
    "category",
    "is_compulsory",
];
const maxCsvFileSize = 2 * 1024 * 1024;
const maxCsvRows = 500;

interface CurriculumImport {
    rowNumber: number;
    courseId: string;
    level: number;
    periodSequence: number;
    category: CurriculumItem["category"];
    isCompulsory: boolean;
}

type CurriculumImportResult =
    | { rowNumber: number; curriculum: CurriculumItem }
    | { rowNumber: number; error: string };

interface CurriculumApiResponse {
    curriculum?: CurriculumItem;
    error?: string;
    message?: string;
}

function isCurriculumCategory(
    value: string
): value is CurriculumItem["category"] {
    return categories.some((category) => category === value);
}

function downloadCurriculumTemplate(courses: Course[]) {
    const rows = [
        curriculumCsvColumns,
        ...courses.map((course) => [
            course.code,
            "",
            "",
            "CORE",
            "true",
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
    link.download = "curriculum-upload-template.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function CurriculumManagement({
    slug,
    programmeId,
    calendarType,
    canManage,
    institutionName,
    programmeName,
}: CurriculumManagementProps) {
    const [curriculum, setCurriculum] = useState<CurriculumItem[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [importing, setImporting] = useState(false);
    const [importStatus, setImportStatus] = useState("");
    const [importError, setImportError] = useState("");
    const [importRowErrors, setImportRowErrors] = useState<string[]>([]);
    const uploadInputRef = useRef<HTMLInputElement>(null);
    const [versions, setVersions] = useState<CurriculumVersion[]>([]);
    const [showVersionHistory, setShowVersionHistory] = useState(false);
    const [loadingVersions, setLoadingVersions] = useState(false);
    const [creatingVersion, setCreatingVersion] = useState(false);
    const [printedDate, setPrintedDate] = useState("");

    const [versionTitle, setVersionTitle] = useState("");
    const [versionNotes, setVersionNotes] = useState("");

    const [form, setForm] = useState({
        courseId: "",
        level: "100",
        periodSequence: "1",
        category: "CORE",
        isCompulsory: true,
    });

    const periodCount = calendarType === "TRIMESTER" ? 3 : 2;
    const periodLabel = calendarType === "TRIMESTER"
        ? "Trimester"
        : "Semester";

    const loadData = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [curriculumResponse, coursesResponse] =
                await Promise.all([
                    fetch(
                        `/api/institutions/${slug}/curriculum?programmeId=${encodeURIComponent(programmeId)}`
                    ),
                    fetch(`/api/institutions/${slug}/courses`),
                ]);

            const curriculumData = await curriculumResponse.json();
            const coursesData = await coursesResponse.json();

            if (!curriculumResponse.ok) {
                throw new Error(
                    curriculumData.error || "Unable to load curriculum."
                );
            }

            if (!coursesResponse.ok) {
                throw new Error(
                    coursesData.error || "Unable to load courses."
                );
            }

            setCurriculum(curriculumData.curriculum || []);
            setCourses(coursesData.courses || []);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load curriculum."
            );
        } finally {
            setLoading(false);
        }
    }, [slug, programmeId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    useEffect(() => {
        const frameId = window.requestAnimationFrame(() => {
            setPrintedDate(new Date().toLocaleDateString());
        });

        return () => window.cancelAnimationFrame(frameId);
    }, []);

    const loadVersions = useCallback(async () => {
        setLoadingVersions(true);

        try {
            const response = await fetch(
                `/api/institutions/${slug}/curriculum/versions?programmeId=${programmeId}`
            );

            const data: CurriculumVersionApiResponse = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to load curriculum versions.");
            }

            setVersions(data.versions || []);
        } catch (error) {
            console.error("Load curriculum versions error:", error);
            window.alert(
                error instanceof Error
                    ? error.message
                    : "Unable to load curriculum versions."
            );
        } finally {
            setLoadingVersions(false);
        }
    }, [slug, programmeId]);

    const handleCreateVersion = async () => {
        if (!versionTitle.trim()) {
            window.alert("Please enter a version title.");
            return;
        }

        setCreatingVersion(true);

        try {
            const response = await fetch(
                `/api/institutions/${slug}/curriculum/versions`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        programmeId,
                        title: versionTitle.trim(),
                        notes: versionNotes.trim(),
                    }),
                }
            );

            const data: CurriculumVersionApiResponse = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to create curriculum version.");
            }

            setVersionTitle("");
            setVersionNotes("");

            await loadVersions();

            window.alert(data.message || "Curriculum version created successfully.");
        } catch (error) {
            console.error("Create curriculum version error:", error);
            window.alert(
                error instanceof Error
                    ? error.message
                    : "Unable to create curriculum version."
            );
        } finally {
            setCreatingVersion(false);
        }
    };
    const handleViewVersion = async (versionId: string) => {
        try {
            const response = await fetch(
                `/api/institutions/${slug}/curriculum/versions/${versionId}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to retrieve curriculum version.");
            }

            console.log("Saved curriculum version:", data.version);

            // We'll display the historical curriculum in a dedicated view next.
        } catch (error) {
            console.error("View curriculum version error:", error);

            window.alert(
                error instanceof Error
                    ? error.message
                    : "Unable to retrieve curriculum version."
            );
        }
    };

    function resetForm() {
        setForm({
            courseId: "",
            level: "100",
            periodSequence: "1",
            category: "CORE",
            isCompulsory: true,
        });
        setEditingId(null);
        setShowForm(false);
        setError("");
    }

    function startEdit(item: CurriculumItem) {
        setForm({
            courseId: item.courseId,
            level: String(item.level),
            periodSequence: String(item.periodSequence),
            category: item.category,
            isCompulsory: item.isCompulsory,
        });

        setEditingId(item.id);
        setShowForm(true);
        setMessage("");
        setError("");
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        setSaving(true);
        setError("");
        setMessage("");

        const payload = {
            ...(editingId ? { id: editingId } : {}),
            programmeId,
            courseId: form.courseId,
            level: Number(form.level),
            periodSequence: Number(form.periodSequence),
            category: form.category,
            isCompulsory: form.isCompulsory,
        };

        try {
            const response = await fetch(
                `/api/institutions/${slug}/curriculum`,
                {
                    method: editingId ? "PATCH" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(payload),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Unable to save curriculum assignment."
                );
            }

            setMessage(data.message || "Curriculum saved successfully.");
            resetForm();
            await loadData();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong."
            );
        } finally {
            setSaving(false);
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
                    "The CSV must include a header and at least one curriculum row."
                );
            }

            const headers = rows[0].map((header) => header.trim().toLowerCase());

            if (new Set(headers).size !== headers.length) {
                throw new Error("The CSV contains duplicate column names.");
            }

            const missingColumns = curriculumCsvColumns.filter(
                (column) => !headers.includes(column)
            );

            if (missingColumns.length > 0) {
                throw new Error(
                    `Missing required columns: ${missingColumns.join(", ")}.`
                );
            }

            const dataRows = rows.slice(1);

            if (dataRows.length > maxCsvRows) {
                throw new Error(
                    `Upload no more than ${maxCsvRows} curriculum rows at a time.`
                );
            }

            const columnIndexes = new Map(
                headers.map((header, index) => [header, index])
            );
            const coursesByCode = new Map<string, Course[]>();

            for (const course of courses) {
                const code = course.code.trim().toUpperCase();
                const matches = coursesByCode.get(code) ?? [];
                matches.push(course);
                coursesByCode.set(code, matches);
            }

            const imports: CurriculumImport[] = [];
            const rowErrors: string[] = [];
            const includedCourseIds = new Set<string>();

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

                const courseCode = removeSpreadsheetTextPrefix(
                    getCell("course_code")
                ).toUpperCase();

                if (!courseCode) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: course_code is required.`
                    );
                    return;
                }

                const courseMatches = coursesByCode.get(courseCode);

                if (!courseMatches || courseMatches.length === 0) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: course code "${courseCode}" was not found.`
                    );
                    return;
                }

                if (courseMatches.length > 1) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: course code "${courseCode}" is ambiguous.`
                    );
                    return;
                }

                const course = courseMatches[0];

                if (course.status !== "ACTIVE") {
                    rowErrors.push(
                        `CSV row ${rowNumber}: only active courses can be assigned.`
                    );
                    return;
                }

                if (curriculum.some((item) => item.courseId === course.id)) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: course "${courseCode}" is already assigned to this programme.`
                    );
                    return;
                }

                if (includedCourseIds.has(course.id)) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: course "${courseCode}" appears more than once in the upload.`
                    );
                    return;
                }

                const level = Number(getCell("level"));
                const periodSequence = Number(getCell("period_sequence"));
                const categoryValue = getCell("category").toUpperCase() || "CORE";
                const compulsoryValue = getCell("is_compulsory").toLowerCase();
                const isCompulsory =
                    compulsoryValue === "" || compulsoryValue === "true"
                        ? true
                        : compulsoryValue === "false"
                            ? false
                            : null;

                if (!levels.includes(level)) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: level must be one of ${levels.join(", ")}.`
                    );
                    return;
                }

                if (
                    !Number.isInteger(periodSequence) ||
                    periodSequence < 1 ||
                    periodSequence > periodCount
                ) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: period_sequence must be from 1 to ${periodCount}.`
                    );
                    return;
                }

                if (!isCurriculumCategory(categoryValue)) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: category must be CORE, ELECTIVE, REQUIRED or OPTIONAL.`
                    );
                    return;
                }

                if (isCompulsory === null) {
                    rowErrors.push(
                        `CSV row ${rowNumber}: is_compulsory must be true or false.`
                    );
                    return;
                }

                imports.push({
                    rowNumber,
                    courseId: course.id,
                    level,
                    periodSequence,
                    category: categoryValue,
                    isCompulsory,
                });
                includedCourseIds.add(course.id);
            });

            const createdCurriculum: CurriculumItem[] = [];
            const batchSize = 5;

            for (let offset = 0; offset < imports.length; offset += batchSize) {
                const batch = imports.slice(offset, offset + batchSize);
                const end = Math.min(offset + batch.length, imports.length);
                setImportStatus(
                    `Assigning curriculum rows ${offset + 1}-${end} of ${imports.length}...`
                );

                const results = await Promise.all(
                    batch.map(
                        async (item): Promise<CurriculumImportResult> => {
                            try {
                                const response = await fetch(
                                    `/api/institutions/${slug}/curriculum`,
                                    {
                                        method: "POST",
                                        headers: {
                                            "Content-Type": "application/json",
                                        },
                                        body: JSON.stringify({
                                            programmeId,
                                            courseId: item.courseId,
                                            level: item.level,
                                            periodSequence: item.periodSequence,
                                            category: item.category,
                                            isCompulsory: item.isCompulsory,
                                        }),
                                    }
                                );
                                const result =
                                    (await response.json()) as CurriculumApiResponse;

                                if (!response.ok) {
                                    return {
                                        rowNumber: item.rowNumber,
                                        error:
                                            result.error ||
                                            result.message ||
                                            "Unable to assign course.",
                                    };
                                }

                                if (!result.curriculum) {
                                    return {
                                        rowNumber: item.rowNumber,
                                        error: "The server returned an invalid response.",
                                    };
                                }

                                return {
                                    rowNumber: item.rowNumber,
                                    curriculum: result.curriculum,
                                };
                            } catch (uploadError) {
                                return {
                                    rowNumber: item.rowNumber,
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
                    if ("curriculum" in result) {
                        createdCurriculum.push(result.curriculum);
                    } else {
                        rowErrors.push(
                            `CSV row ${result.rowNumber}: ${result.error}`
                        );
                    }
                }
            }

            if (createdCurriculum.length > 0) {
                setCurriculum((current) =>
                    [...current, ...createdCurriculum].sort(
                        (a, b) =>
                            a.level - b.level ||
                            a.periodSequence - b.periodSequence ||
                            a.course.code.localeCompare(b.course.code)
                    )
                );
            }

            setImportRowErrors(rowErrors);
            setImportStatus(
                `Assigned ${createdCurriculum.length} course${createdCurriculum.length === 1 ? "" : "s"}; ${rowErrors.length} row${rowErrors.length === 1 ? "" : "s"} failed.`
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
            "Are you sure you want to remove this course from the programme curriculum?"
        );

        if (!confirmed) return;

        setError("");
        setMessage("");
        setDeletingId(id);

        try {
            const response = await fetch(
                `/api/institutions/${slug}/curriculum`,
                {
                    method: "DELETE",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ id }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Unable to remove course."
                );
            }

            setMessage(data.message || "Course removed successfully.");
            await loadData();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to remove course."
            );
        } finally {
            setDeletingId(null);
        }
    }

    function handleExport() {
        const headers = [
            "Level",
            "Academic Period",
            "Course Code",
            "Course Title",
            "Credit Hours",
            "Category",
            "Requirement",
        ];
    
        const rows = curriculum.map((item) => [
            item.level,
            `${periodLabel} ${item.periodSequence}`,
            item.course.code,
            item.course.title,
            item.course.creditHours,
            item.category,
            item.isCompulsory ? "Compulsory" : "Non-compulsory",
        ]);
    
        const csvContent = [
            headers,
            ...rows,
        ]
            .map((row) =>
                row.map((value) =>
                    `"${String(value).replace(/"/g, '""')}"`
                ).join(",")
            )
            .join("\n");
    
        const blob = new Blob(
            ["\uFEFF" + csvContent],
            { type: "text/csv;charset=utf-8;" }
        );
    
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
    
        link.href = url;
        link.download = `programme-curriculum-${programmeId}.csv`;
        link.click();
    
        URL.revokeObjectURL(url);
    }

    function handlePrint() {
        window.print();
    }

    const assignedCourseIds = curriculum
        .filter((item) => item.id !== editingId)
        .map((item) => item.courseId);

    const availableCourses = courses.filter(
        (course) =>
            course.status === "ACTIVE" &&
            !assignedCourseIds.includes(course.id)
    );

    const filteredCurriculum = curriculum.filter((item) => {
        const query = search.toLowerCase();

        return (
            item.course.code.toLowerCase().includes(query) ||
            item.course.title.toLowerCase().includes(query) ||
            String(item.level).includes(query)
        );
    });

    const groupedLevels = [...new Set(
        filteredCurriculum.map((item) => item.level)
    )].sort((a, b) => a - b);

    const totalCreditHours = curriculum.reduce(
        (total, item) => total + item.course.creditHours,
        0
    );

    const levelCreditHours = levels.map((level) => ({
        level,
        courses: curriculum.filter((item) => item.level === level).length,
        credits: curriculum
            .filter((item) => item.level === level)
            .reduce(
                (total, item) => total + item.course.creditHours,
                0
            ),
    }));

    return (
        <div className="space-y-6">
            <div className="print-only mb-8 text-center">
                <h1 className="text-2xl font-bold uppercase text-gray-900">
                    {institutionName}
                </h1>

                <h2 className="mt-3 text-xl font-semibold text-gray-800">
                    {programmeName}
                </h2>

                <h3 className="mt-2 text-lg font-medium text-gray-700">
                    Programme Curriculum
                </h3>

                <p className="mt-2 text-sm text-gray-600">
                    Academic Structure: {calendarType === "SEMESTER" ? "Semester System" : "Trimester System"}
                </p>

                <p className="mt-1 text-sm text-gray-500">
                    Date Printed: {printedDate}
                </p>

                <hr className="mt-5 border-gray-400" />
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl font-semibold text-gray-900">
                        Curriculum Management
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Manage courses assigned to this programme.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={handleExport}
                        disabled={loading || curriculum.length === 0}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Download size={16} />
                        Export CSV
                    </button>

                    <button
                        type="button"
                        onClick={handlePrint}
                        disabled={loading || curriculum.length === 0}
                        className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Printer size={16} />
                        Print Curriculum
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setShowVersionHistory(true);
                            loadVersions();
                        }}
                        className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
                    >
                        <History size={17} />
                        Version History
                    </button>

                    {canManage && (
                        <>
                            <input
                                ref={uploadInputRef}
                                type="file"
                                accept=".csv,text/csv"
                                onChange={handleBulkUpload}
                                disabled={
                                    loading ||
                                    saving ||
                                    importing ||
                                    deletingId !== null ||
                                    showForm
                                }
                                className="hidden"
                            />

                            <button
                                type="button"
                                onClick={() =>
                                    downloadCurriculumTemplate(availableCourses)
                                }
                                disabled={
                                    loading ||
                                    saving ||
                                    importing ||
                                    deletingId !== null ||
                                    showForm
                                }
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Download size={16} />
                                Download Template
                            </button>

                            <button
                                type="button"
                                onClick={() => uploadInputRef.current?.click()}
                                disabled={
                                    loading ||
                                    saving ||
                                    importing ||
                                    deletingId !== null ||
                                    showForm
                                }
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {importing ? (
                                    <Loader2 size={16} className="animate-spin" />
                                ) : (
                                    <Upload size={16} />
                                )}
                                {importing ? "Uploading..." : "Upload CSV"}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    resetForm();
                                    setShowForm(true);
                                    setMessage("");
                                }}
                                disabled={
                                    loading ||
                                    saving ||
                                    importing ||
                                    deletingId !== null
                                }
                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Plus size={17} />
                                Add Course
                            </button>
                        </>
                    )}
                </div>
            </div>
            {message && (
                <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                    {message}
                </div>
            )}

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {canManage && (
                <div className="space-y-2">
                    <p className="text-xs text-gray-500">
                        CSV columns: course_code, level (100-900),
                        period_sequence (1-{periodCount}), category (CORE,
                        ELECTIVE, REQUIRED or OPTIONAL), and is_compulsory
                        (true/false). Maximum 500 rows and 2 MB; valid rows are
                        saved even when other rows fail.
                    </p>

                    {importStatus && (
                        <p className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">
                            {importStatus}
                        </p>
                    )}

                    {importError && (
                        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {importError}
                        </p>
                    )}

                    {importRowErrors.length > 0 && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                            <p className="font-medium">
                                {importRowErrors.length} row(s) could not be
                                imported:
                            </p>
                            <ul className="mt-2 list-inside list-disc space-y-1">
                                {importRowErrors.slice(0, 10).map((rowError) => (
                                    <li key={rowError}>{rowError}</li>
                                ))}
                            </ul>
                            {importRowErrors.length > 10 && (
                                <p className="mt-2">
                                    And {importRowErrors.length - 10} more.
                                </p>
                            )}
                        </div>
                    )}
                </div>
            )}

            {showForm && canManage && (
                <div className="rounded-xl border border-gray-200 bg-white p-6">
                    <div className="mb-5 flex items-center justify-between">
                        <h3 className="font-semibold text-gray-900">
                            {editingId ? "Edit Course Assignment" : "Assign Course"}
                        </h3>

                        <button
                            type="button"
                            onClick={resetForm}
                            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Course
                                </label>

                                <select
                                    required
                                    value={form.courseId}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            courseId: e.target.value,
                                        })
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                >
                                    <option value="">
                                        Select a course
                                    </option>

                                    {courses
                                        .filter(
                                            (course) =>
                                                course.status === "ACTIVE" &&
                                                (
                                                    !assignedCourseIds.includes(course.id) ||
                                                    course.id === form.courseId
                                                )
                                        )
                                        .map((course) => (
                                            <option
                                                key={course.id}
                                                value={course.id}
                                            >
                                                {course.code} - {course.title}
                                            </option>
                                        ))}
                                </select>

                                {availableCourses.length === 0 && !editingId && (
                                    <p className="mt-2 text-xs text-amber-600">
                                        No unassigned active courses are available.
                                        Add courses to the Course Catalogue first.
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Level
                                </label>

                                <select
                                    value={form.level}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            level: e.target.value,
                                        })
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                >
                                    {levels.map((level) => (
                                        <option key={level} value={level}>
                                            Level {level}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    {periodLabel}
                                </label>

                                <select
                                    value={form.periodSequence}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            periodSequence: e.target.value,
                                        })
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                >
                                    {Array.from(
                                        { length: periodCount },
                                        (_, index) => index + 1
                                    ).map((period) => (
                                        <option key={period} value={period}>
                                            {periodLabel} {period}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Course Category
                                </label>

                                <select
                                    value={form.category}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            category: e.target.value,
                                        })
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                >
                                    {categories.map((category) => (
                                        <option key={category} value={category}>
                                            {category}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <label className="flex items-center gap-2 text-sm text-gray-700">
                            <input
                                type="checkbox"
                                checked={form.isCompulsory}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        isCompulsory: e.target.checked,
                                    })
                                }
                                className="h-4 w-4 rounded border-gray-300 text-blue-600"
                            />
                            Compulsory course
                        </label>

                        <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-5">
                            <button
                                type="button"
                                onClick={resetForm}
                                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={saving || importing || !form.courseId}
                                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {saving && (
                                    <Loader2 size={16} className="animate-spin" />
                                )}
                                {editingId ? "Save Changes" : "Assign Course"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <p className="text-sm text-gray-500">
                        Total Courses
                    </p>
                    <p className="mt-2 text-2xl font-bold text-gray-900">
                        {curriculum.length}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <p className="text-sm text-gray-500">
                        Total Credit Hours
                    </p>
                    <p className="mt-2 text-2xl font-bold text-blue-600">
                        {totalCreditHours}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <p className="text-sm text-gray-500">
                        Academic Levels
                    </p>
                    <p className="mt-2 text-2xl font-bold text-gray-900">
                        {levelCreditHours.length}
                    </p>
                </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6">
                <h3 className="mb-5 font-semibold text-gray-900">
                    Credit Hours by Academic Level
                </h3>

                <div className="space-y-5">
                    {levelCreditHours.length === 0 ? (
                        <p className="text-sm text-gray-500">
                            No credit-hour data available yet.
                        </p>
                    ) : (
                        levelCreditHours.map((item) => (
                            <div key={item.level}>
                                <div className="mb-2 flex items-center justify-between">
                                    <span className="text-sm font-medium text-gray-700">
                                        Level {item.level}
                                    </span>

                                    <span className="text-sm text-gray-500">
                                        {item.courses} courses · {item.credits} credits
                                    </span>
                                </div>

                                <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                                    <div
                                        className="h-full rounded-full bg-blue-600"
                                        style={{
                                            width: `${totalCreditHours > 0
                                                    ? (item.credits / totalCreditHours) * 100
                                                    : 0
                                                }%`,
                                        }}
                                    />
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-sm">
                    <Search
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search courses or levels..."
                        className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
                    />
                </div>

                <p className="text-sm text-gray-500">
                    {curriculum.length} assigned course(s)
                </p>
            </div>

            {loading ? (
                <div className="flex items-center justify-center rounded-xl border border-gray-200 bg-white py-16">
                    <Loader2 className="animate-spin text-blue-600" size={26} />
                    <span className="ml-3 text-sm text-gray-500">
                        Loading curriculum...
                    </span>
                </div>
            ) : curriculum.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
                    <BookOpen size={36} className="mx-auto text-gray-400" />

                    <h3 className="mt-4 font-semibold text-gray-900">
                        No courses assigned yet
                    </h3>

                    <p className="mt-2 text-sm text-gray-500">
                        {canManage
                            ? "Use the Add Course button to start building this programme's curriculum."
                            : "No courses have been assigned to this programme yet."}
                    </p>
                </div>
            ) : filteredCurriculum.length === 0 ? (
                <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
                    No matching courses found.
                </div>
            ) : (
                <div className="space-y-6">
                    {groupedLevels.map((level) => (
                        <div
                            key={level}
                            className="overflow-hidden rounded-xl border border-gray-200 bg-white"
                        >
                            <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
                                <h3 className="font-semibold text-gray-900">
                                    Level {level}
                                </h3>
                            </div>

                            {Array.from(
                                { length: periodCount },
                                (_, index) => index + 1
                            ).map((period) => {
                                const items = filteredCurriculum.filter(
                                    (item) =>
                                        item.level === level &&
                                        item.periodSequence === period
                                );

                                if (items.length === 0) return null;

                                return (
                                    <div
                                        key={period}
                                        className="border-b border-gray-100 p-6 last:border-0"
                                    >
                                        <h4 className="mb-4 text-sm font-semibold text-blue-700">
                                            {periodLabel} {period}
                                        </h4>

                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm">
                                                <thead>
                                                    <tr className="border-b border-gray-200 text-gray-500">
                                                        <th className="px-3 py-3 font-medium">
                                                            Course Code
                                                        </th>
                                                        <th className="px-3 py-3 font-medium">
                                                            Course Title
                                                        </th>
                                                        <th className="px-3 py-3 font-medium">
                                                            Credits
                                                        </th>
                                                        <th className="px-3 py-3 font-medium">
                                                            Category
                                                        </th>
                                                        <th className="px-3 py-3 font-medium">
                                                            Requirement
                                                        </th>
                                                        {canManage && (
                                                            <th className="px-3 py-3 text-right font-medium">
                                                                Actions
                                                            </th>
                                                        )}
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {items.map((item) => (
                                                        <tr
                                                            key={item.id}
                                                            className="border-b border-gray-100 last:border-0"
                                                        >
                                                            <td className="px-3 py-4 font-medium text-gray-900">
                                                                {item.course.code}
                                                            </td>

                                                            <td className="px-3 py-4 text-gray-700">
                                                                {item.course.title}
                                                            </td>

                                                            <td className="px-3 py-4 text-gray-700">
                                                                {item.course.creditHours}
                                                            </td>

                                                            <td className="px-3 py-4 text-gray-700">
                                                                {item.category}
                                                            </td>

                                                            <td className="px-3 py-4 text-gray-700">
                                                                {item.isCompulsory
                                                                    ? "Compulsory"
                                                                    : "Non-compulsory"}
                                                            </td>

                                                            {canManage && (
                                                                <td className="px-3 py-4">
                                                                    <div className="flex justify-end gap-2">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => startEdit(item)}
                                                                            title="Edit assignment"
                                                                            disabled={
                                                                                saving ||
                                                                                importing ||
                                                                                deletingId !== null
                                                                            }
                                                                            className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                                                                        >
                                                                            <Pencil size={16} />
                                                                        </button>

                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleDelete(item.id)}
                                                                            title="Remove course"
                                                                            disabled={
                                                                                saving ||
                                                                                importing ||
                                                                                deletingId !== null
                                                                            }
                                                                            className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                                                        >
                                                                            <Trash2 size={16} />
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
                                );
                            })}
                        </div>
                    ))}
                </div>
            )}


            {showVersionHistory && (
                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm no-print">
                    <div className="mb-6 flex items-center justify-between">
                        <div>
                            <h3 className="text-lg font-semibold text-gray-900">
                                Curriculum Version History
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">
                                View and manage saved curriculum versions.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setShowVersionHistory(false)}
                            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {canManage && (
                        <div className="mb-6 rounded-lg border border-blue-100 bg-blue-50 p-5">
                            <h4 className="mb-4 font-semibold text-gray-900">
                                Create New Version
                            </h4>

                            <div className="space-y-4">
                                <div>
                                    <label className="mb-1 block text-sm font-medium text-gray-700">
                                        Version Title
                                    </label>
                                    <input
                                        type="text"
                                        value={versionTitle}
                                        onChange={(e) =>
                                            setVersionTitle(e.target.value)
                                        }
                                        placeholder="e.g. 2027/2028 Revised Curriculum"
                                        maxLength={200}
                                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-sm font-medium text-gray-700">
                                        Notes (Optional)
                                    </label>
                                    <textarea
                                        value={versionNotes}
                                        onChange={(e) =>
                                            setVersionNotes(e.target.value)
                                        }
                                        placeholder="Describe the reason for this curriculum version..."
                                        rows={3}
                                        maxLength={2000}
                                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={handleCreateVersion}
                                    disabled={creatingVersion || !versionTitle.trim()}
                                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {creatingVersion ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                        <Save size={16} />
                                    )}
                                    {creatingVersion
                                        ? "Creating Version..."
                                        : "Save Curriculum Version"}
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="mb-3 flex items-center justify-between">
                        <h4 className="font-semibold text-gray-900">
                            Saved Versions
                        </h4>

                        <button
                            type="button"
                            onClick={loadVersions}
                            disabled={loadingVersions}
                            className="text-sm font-medium text-blue-600 hover:text-blue-700"
                        >
                            Refresh
                        </button>
                    </div>

                    {loadingVersions ? (
                        <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
                            <Loader2 size={18} className="animate-spin" />
                            Loading versions...
                        </div>
                    ) : versions.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-gray-300 py-10 text-center">
                            <History size={30} className="mx-auto text-gray-400" />
                            <p className="mt-3 text-sm text-gray-500">
                                No curriculum versions have been saved yet.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {versions.map((version) => (
                                <div
                                    key={version.id}
                                    className="flex flex-col gap-3 rounded-lg border border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="rounded-md bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-700">
                                                Version {version.versionNumber}
                                            </span>
                                            <h5 className="font-semibold text-gray-900">
                                                {version.title}
                                            </h5>
                                        </div>
                                        <div className="flex justify-end">
                                            <button
                                                type="button"
                                                onClick={() => handleViewVersion(version.id)}
                                                title="View saved curriculum"
                                                className="inline-flex items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
                                            >
                                                <Eye size={16} />
                                                View Version
                                            </button>
                                        </div>

                                        {version.notes && (
                                            <p className="mt-2 text-sm text-gray-600">
                                                {version.notes}
                                            </p>
                                        )}

                                        <p className="mt-2 text-xs text-gray-500">
                                            {version._count.courses} courses
                                            {" · "}
                                            Created {new Date(
                                                version.createdAt
                                            ).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            <div className="print-only mt-16 break-inside-avoid">
                <h3 className="mb-10 text-center text-lg font-bold uppercase text-gray-900">
                    Approval and Sign-off
                </h3>

                <div className="grid grid-cols-3 gap-10">
                    <div>
                        <div className="mb-3 mt-12 border-b border-gray-800" />
                        <p className="font-semibold text-gray-900">
                            Prepared by
                        </p>
                        <p className="mt-1 text-sm text-gray-700">
                            Head of Department
                        </p>
                        <p className="mt-2 text-sm text-gray-600">
                            Date: __________________
                        </p>
                    </div>

                    <div>
                        <div className="mb-3 mt-12 border-b border-gray-800" />
                        <p className="font-semibold text-gray-900">
                            Reviewed by
                        </p>
                        <p className="mt-1 text-sm text-gray-700">
                            Dean of Faculty
                        </p>
                        <p className="mt-2 text-sm text-gray-600">
                            Date: __________________
                        </p>
                    </div>

                    <div>
                        <div className="mb-3 mt-12 border-b border-gray-800" />
                        <p className="font-semibold text-gray-900">
                            Approved by
                        </p>
                        <p className="mt-1 text-sm text-gray-700">
                            Academic Board
                        </p>
                        <p className="mt-2 text-sm text-gray-600">
                            Date: __________________
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
