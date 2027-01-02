"use client";

import { useCallback, useEffect, useState } from "react";
import {
    Search,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    Eye,
    X,
    ClipboardList,
    Users,
} from "lucide-react";

interface StoredFile {
    originalName: string;
    storagePath: string;
    mimeType: string;
    size: number;
}

interface RequirementResponse {
    id: string;
    requirementName: string;
    requirementType: string;
    value: string | null;
    reviewStatus: string;
    reviewComment: string | null;
    requirement: {
        isRequired: boolean;
    };
}
interface ApplicationStatusHistory {
    id: string;
    previousStatus: string;
    newStatus: string;
    createdAt: string;
    changedBy: {
        firstName: string;
        lastName: string;
    };
}

interface ApplicationReviewNote {
    id: string;
    note: string;
    createdAt: string;
    createdBy: {
        firstName: string;
        lastName: string;
    };
}

interface ApplicationCommunication {
    id: string;
    type: "EMAIL" | "PHONE" | "SMS" | "OTHER";
    direction: "INBOUND" | "OUTBOUND";
    subject: string | null;
    message: string;
    contactedAt: string;
    createdAt: string;
    recordedBy: {
        firstName: string;
        lastName: string;
    };
}

interface ApplicationAssignment {
    id: string;
    assignedAt: string;
    unassignedAt: string | null;
    assignedTo: {
        id: string;
        firstName: string;
        lastName: string;
        email: string;
    };
    assignedBy: {
        firstName: string;
        lastName: string;
    };
}

interface AdmissionsStaff {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
}

interface Application {
    id: string;
    applicationNumber: string;
    firstName: string;
    lastName: string;
    otherNames: string | null;
    email: string;
    phone: string;
    dateOfBirth: string | null;
    gender: string | null;
    nationality: string | null;
    address: string | null;
    status: string;
    createdAt: string;
    programme: {
        id: string;
        name: string;
        code: string;
        qualification: string;
    };
    admissionCycle: {
        id: string;
        name: string;
        startDate: string;
        endDate: string;
        status: string;
    };
    student: {
        id: string;
        studentNumber: string;
        status: string;
    } | null;

    requirementResponses: RequirementResponse[];
}

interface Props {
    slug: string;
}

const statuses = [
    "ALL",
    "SUBMITTED",
    "UNDER_REVIEW",
    "SHORTLISTED",
    "WAITLISTED",
    "OFFERED",
    "ACCEPTED",
    "DECLINED",
    "REJECTED",
    "WITHDRAWN",
];

const statusStyles: Record<string, string> = {
    DRAFT: "bg-gray-100 text-gray-700",
    SUBMITTED: "bg-blue-100 text-blue-700",
    UNDER_REVIEW: "bg-amber-100 text-amber-700",
    SHORTLISTED: "bg-purple-100 text-purple-700",
    WAITLISTED: "bg-orange-100 text-orange-700",
    OFFERED: "bg-indigo-100 text-indigo-700",
    ACCEPTED: "bg-green-100 text-green-700",
    DECLINED: "bg-gray-100 text-gray-700",
    REJECTED: "bg-red-100 text-red-700",
    WITHDRAWN: "bg-gray-100 text-gray-600",
};

function getStoredFiles(value: string | null): StoredFile[] {
    if (!value) return [];

    try {
        const parsed = JSON.parse(value);
        const files = Array.isArray(parsed) ? parsed : [parsed];

        return files.filter(
            (file): file is StoredFile =>
                file &&
                typeof file.originalName === "string" &&
                typeof file.mimeType === "string"
        );
    } catch {
        return [];
    }
}

export default function ApplicationsManagement({ slug }: Props) {
    const [applications, setApplications] = useState<Application[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [selectedApplication, setSelectedApplication] =
        useState<Application | null>(null);
    const [convertingApplication, setConvertingApplication] = useState(false);
    const [conversionMessage, setConversionMessage] = useState("");
    const [conversionError, setConversionError] = useState("");
    const [conversionStudentNumber, setConversionStudentNumber] = useState("");
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [newStatus, setNewStatus] = useState("");
    const [reviewingResponseId, setReviewingResponseId] = useState("");
    const [reviewStatus, setReviewStatus] = useState("PENDING");
    const [reviewComment, setReviewComment] = useState("");
    const [savingReview, setSavingReview] = useState(false);
    const [statusHistory, setStatusHistory] = useState<ApplicationStatusHistory[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [showStatusHistory, setShowStatusHistory] = useState(false);
    const [reviewNotes, setReviewNotes] = useState<ApplicationReviewNote[]>([]);
    const [loadingNotes, setLoadingNotes] = useState(false);
    const [newReviewNote, setNewReviewNote] = useState("");
    const [savingNote, setSavingNote] = useState(false);
    const [showReviewNotes, setShowReviewNotes] = useState(false);
    const [communications, setCommunications] = useState<ApplicationCommunication[]>([]);
    const [loadingCommunications, setLoadingCommunications] = useState(false);
    const [savingCommunication, setSavingCommunication] = useState(false);
    const [showCommunications, setShowCommunications] = useState(false);

    const [communicationForm, setCommunicationForm] = useState({
        type: "EMAIL",
        direction: "OUTBOUND",
        subject: "",
        message: "",
        contactedAt: "",
    });
    const [assignments, setAssignments] = useState<ApplicationAssignment[]>([]);
    const [admissionsStaff, setAdmissionsStaff] = useState<AdmissionsStaff[]>([]);
    const [loadingAssignments, setLoadingAssignments] = useState(false);
    const [loadingStaff, setLoadingStaff] = useState(false);
    const [savingAssignment, setSavingAssignment] = useState(false);
    const [showAssignments, setShowAssignments] = useState(false);
    const [selectedStaffId, setSelectedStaffId] = useState("");

    const loadApplications = useCallback(async () => {
        try {
            setLoading(true);
            setError("");


            const response = await fetch(
                `/api/institutions/${encodeURIComponent(slug)}/applications?page=${page}&limit=20`
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to load applications."
                );
            }

            setApplications(result.applications || []);
            setTotal(result.pagination?.total || 0);
            setTotalPages(result.pagination?.totalPages || 1);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to load applications."
            );
        } finally {
            setLoading(false);
        }
    }, [slug, page]);

    useEffect(() => {
        loadApplications();
    }, [loadApplications]);

    const filteredApplications = applications.filter((application) => {
        const fullName = [
            application.firstName,
            application.otherNames || "",
            application.lastName,
        ].join(" ");

        const matchesSearch = [
            fullName,
            application.applicationNumber,
            application.email,
            application.phone,
            application.programme.name,
            application.programme.code,
        ]
            .join(" ")
            .toLowerCase()
            .includes(search.toLowerCase());

        const matchesStatus =
            statusFilter === "ALL" ||
            application.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const formatDate = (date: string) =>
        new Date(date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });

    const handleStatusUpdate = async () => {
        if (!selectedApplication || !newStatus) return;

        try {
            setUpdatingStatus(true);

            const response = await fetch(
                `/api/institutions/${encodeURIComponent(slug)}/applications/${selectedApplication.id}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ status: newStatus }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to update status.");
            }

            setSelectedApplication((current) =>
                current
                    ? { ...current, status: result.application.status }
                    : null
            );

            setApplications((current) =>
                current.map((application) =>
                    application.id === selectedApplication.id
                        ? { ...application, status: result.application.status }
                        : application
                )
            );

            setNewStatus("");
            alert("Application status updated successfully.");
        } catch (err) {
            alert(
                err instanceof Error
                    ? err.message
                    : "Failed to update application status."
            );
        } finally {
            setUpdatingStatus(false);
        }
        };
    const handleConvertToStudent = async () => {
        if (!selectedApplication) return;

        if (!conversionStudentNumber.trim()) {
            setConversionError("Please enter a student number.");
            return;
        }

        setConvertingApplication(true);
        setConversionError("");
        setConversionMessage("");

        try {
            const response = await fetch(
                `/api/institutions/${encodeURIComponent(slug)}/applications/${selectedApplication.id}/convert-to-student`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        studentNumber: conversionStudentNumber.trim().toUpperCase(),
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to convert application.");
            }

            setConversionMessage(
                `Student ${data.student.studentNumber} created successfully.`
            );

            setConversionStudentNumber("");
        } catch (error) {
            setConversionError(
                error instanceof Error
                    ? error.message
                    : "An unexpected error occurred."
            );
        } finally {
            setConvertingApplication(false);
        }
        };


    async function handleDocumentReview(responseId: string) {
        if (!selectedApplication) return;

        setSavingReview(true);

        try {
            const response = await fetch(
                `/api/institutions/${encodeURIComponent(slug)}/applications/${selectedApplication.id}/requirements/${responseId}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        reviewStatus,
                        reviewComment,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || "Failed to save document review.");
                return;
            }

            setSelectedApplication((current) => {
                if (!current) return current;

                return {
                    ...current,
                    requirementResponses: current.requirementResponses.map(
                        (item) =>
                            item.id === responseId
                                ? {
                                    ...item,
                                    reviewStatus: result.response.reviewStatus,
                                    reviewComment: result.response.reviewComment,
                                }
                                : item
                    ),
                };
            });

            setReviewingResponseId("");
            setReviewComment("");
            alert("Document review saved successfully.");
        } catch {
            alert("An error occurred while saving the document review.");
        } finally {
            setSavingReview(false);
        }
        }

    async function loadStatusHistory(applicationId: string) {
        setLoadingHistory(true);
        setStatusHistory([]);

        try {
            const response = await fetch(
                `/api/institutions/${encodeURIComponent(slug)}/applications/${applicationId}`
            );

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || "Failed to load application history.");
                return;
            }

            setStatusHistory(result.history || []);
        } catch {
            alert("An error occurred while loading application history.");
        } finally {
            setLoadingHistory(false);
        }
        }

    async function loadReviewNotes(applicationId: string) {
        setLoadingNotes(true);
        setReviewNotes([]);

        try {
            const response = await fetch(
                `/api/institutions/${encodeURIComponent(slug)}/applications/${applicationId}/notes`
            );

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || "Failed to load review notes.");
                return;
            }

            setReviewNotes(result.notes || []);
        } catch {
            alert("An error occurred while loading review notes.");
        } finally {
            setLoadingNotes(false);
        }
        }
    const loadCommunications = async (applicationId: string) => {
        setLoadingCommunications(true);
        if (!selectedApplication) return;

        try {
            const response = await fetch(
                `/api/institutions/${encodeURIComponent(slug)}/applications/${applicationId}/communications`
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to load communications.");
            }

            setCommunications(result.communications || []);
        } catch (error) {
            alert(
                error instanceof Error
                    ? error.message
                    : "Failed to load communications."
            );
        } finally {
            setLoadingCommunications(false);
        }
        };

    const handleAddCommunication = async () => {
        if (!communicationForm.message.trim()) {
            alert("Please enter the communication message.");
            return;
        }

        setSavingCommunication(true);
        if (!selectedApplication) return;

        const applicationId = selectedApplication.id;

        try {
            const response = await fetch(
                `/api/institutions/${encodeURIComponent(slug)}/applications/${applicationId}/communications`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        ...communicationForm,
                        contactedAt: communicationForm.contactedAt
                            ? new Date(communicationForm.contactedAt).toISOString()
                            : undefined,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to record communication.");
            }

            setCommunications((previous) => [
                result.communication,
                ...previous,
            ]);

            setCommunicationForm({
                type: "EMAIL",
                direction: "OUTBOUND",
                subject: "",
                message: "",
                contactedAt: "",
            });

            alert("Communication recorded successfully.");
        } catch (error) {
            alert(
                error instanceof Error
                    ? error.message
                    : "Failed to record communication."
            );
        } finally {
            setSavingCommunication(false);
        }
        };
    const loadAssignments = async (applicationId: string) => {
        setLoadingAssignments(true);
        setLoadingStaff(true);

        if (!selectedApplication) return;

       

        try {
            const [assignmentResponse, staffResponse] = await Promise.all([
                fetch(
                    `/api/institutions/${encodeURIComponent(slug)}/applications/${applicationId}/assignments`,
                ),
                fetch(
                    `/api/institutions/${encodeURIComponent(slug)}/admissions-staff`
                ),
            ]);

            const assignmentResult = await assignmentResponse.json();
            const staffResult = await staffResponse.json();

            if (!assignmentResponse.ok) {
                throw new Error(
                    assignmentResult.message || "Failed to load assignments."
                );
            }

            if (!staffResponse.ok) {
                throw new Error(
                    staffResult.message || "Failed to load admissions staff."
                );
            }

            setAssignments(assignmentResult.assignments || []);
            setAdmissionsStaff(staffResult.staff || []);

            const activeAssignment = (assignmentResult.assignments || []).find(
                (item: ApplicationAssignment) => !item.unassignedAt
            );

            setSelectedStaffId(activeAssignment?.assignedTo.id || "");
        } catch (error) {
            alert(
                error instanceof Error
                    ? error.message
                    : "Failed to load assignment information."
            );
        } finally {
            setLoadingAssignments(false);
            setLoadingStaff(false);
        }
        };

    const handleAssignApplication = async () => {
        if (!selectedStaffId) {
            alert("Please select an admissions officer.");
            return;
        }

        setSavingAssignment(true);
        if (!selectedApplication) return;
        const applicationId = selectedApplication.id;

        try {
            const response = await fetch(
                `/api/institutions/${encodeURIComponent(slug)}/applications/${applicationId}/assignments`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        userId: selectedStaffId,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to assign application."
                );
            }

            setAssignments((previous) => [
                result.assignment,
                ...previous.map((item) =>
                    !item.unassignedAt
                        ? { ...item, unassignedAt: result.assignment.assignedAt }
                        : item
                ),
            ]);

            alert("Application assigned successfully.");
        } catch (error) {
            alert(
                error instanceof Error
                    ? error.message
                    : "Failed to assign application."
            );
        } finally {
            setSavingAssignment(false);
        }
        };

    async function handleAddReviewNote() {
        if (!selectedApplication || !newReviewNote.trim()) return;

        setSavingNote(true);

        try {
            const response = await fetch(
                `/api/institutions/${encodeURIComponent(slug)}/applications/${selectedApplication.id}/notes`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        note: newReviewNote,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || "Failed to add review note.");
                return;
            }

            setReviewNotes((current) => [result.note, ...current]);
            setNewReviewNote("");

            alert("Review note added successfully.");
        } catch {
            alert("An error occurred while adding the review note.");
        } finally {
            setSavingNote(false);
        }
        }

    function getDocumentReviewSummary(responses: RequirementResponse[]) {
        const documents = responses.filter(
            (response) =>
                response.requirementType === "FILE" ||
                response.requirementType === "MULTIPLE_FILES"
        );

        return {
            total: documents.length,
            approved: documents.filter(
                (response) => response.reviewStatus === "APPROVED"
            ).length,
            rejected: documents.filter(
                (response) => response.reviewStatus === "REJECTED"
            ).length,
            pending: documents.filter(
                (response) => response.reviewStatus === "PENDING"
            ).length,
        };
        }

    function getAcceptanceEligibility(responses: RequirementResponse[]) {
        const requiredDocuments = responses.filter(
            (response) =>
                (response.requirementType === "FILE" ||
                    response.requirementType === "MULTIPLE_FILES") &&
                response.requirement.isRequired
        );

        const unapprovedDocuments = requiredDocuments.filter(
            (response) =>
                response.reviewStatus !== "APPROVED" ||
                !response.value
        );

        return {
            canAccept: unapprovedDocuments.length === 0,
            unapprovedDocuments,
        };
        }

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Admission Applications
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        View and manage applications submitted to your institution.
                    </p>
                </div>

                <button
                    onClick={loadApplications}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-blue-50 p-3">
                            <ClipboardList className="text-blue-600" size={22} />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">
                                Total Applications
                            </p>
                            <p className="text-2xl font-bold text-gray-900">
                                {total}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-green-50 p-3">
                            <Users className="text-green-600" size={22} />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">
                                Applications on This Page
                            </p>
                            <p className="text-2xl font-bold text-gray-900">
                                {applications.length}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white">
                <div className="flex flex-col gap-3 border-b border-gray-200 p-4 md:flex-row">
                    <div className="relative flex-1">
                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search applicants, application number or programme..."
                            className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value)}
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                    >
                        {statuses.map((status) => (
                            <option key={status} value={status}>
                                {status === "ALL"
                                    ? "All statuses"
                                    : status.replaceAll("_", " ")}
                            </option>
                        ))}
                    </select>
                </div>

                {error && (
                    <div className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="p-12 text-center text-sm text-gray-500">
                        Loading applications...
                    </div>
                ) : filteredApplications.length === 0 ? (
                    <div className="p-12 text-center">
                        <ClipboardList
                            size={36}
                            className="mx-auto mb-3 text-gray-300"
                        />
                        <p className="font-medium text-gray-700">
                            No applications found
                        </p>
                        <p className="mt-1 text-sm text-gray-500">
                            Applications will appear here when applicants submit them.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-5 py-3">Application</th>
                                    <th className="px-5 py-3">Applicant</th>
                                    <th className="px-5 py-3">Programme</th>
                                    <th className="px-5 py-3">Date Submitted</th>
                                    <th className="px-5 py-3">Status</th>
                                    <th className="px-5 py-3 text-right">Action</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {filteredApplications.map((application) => (
                                    <tr key={application.id} className="hover:bg-gray-50">
                                        <td className="whitespace-nowrap px-5 py-4 font-medium text-blue-700">
                                            {application.applicationNumber}
                                        </td>

                                        <td className="px-5 py-4">
                                            <p className="font-medium text-gray-900">
                                                {application.firstName}{" "}
                                                {application.otherNames || ""}{" "}
                                                {application.lastName}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                {application.email}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4">
                                            <p className="font-medium text-gray-800">
                                                {application.programme.name}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                {application.programme.code}
                                            </p>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                                            {formatDate(application.createdAt)}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4">
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[application.status] ||
                                                    "bg-gray-100 text-gray-700"
                                                    }`}
                                            >
                                                {application.status.replaceAll("_", " ")}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4 text-right">
                                            <button
                                                onClick={() =>
                                                    setSelectedApplication(application)
                                                }
                                                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                                            >
                                                <Eye size={14} />
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-gray-500">
                        Page {page} of {totalPages} · {total} applications
                    </p>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setPage((current) => Math.max(1, current - 1))}
                            disabled={page <= 1 || loading}
                            className="rounded-lg border border-gray-300 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                        >
                            <ChevronLeft size={18} />
                        </button>

                        <button
                            onClick={() =>
                                setPage((current) =>
                                    Math.min(totalPages, current + 1)
                                )
                            }
                            disabled={page >= totalPages || loading}
                            className="rounded-lg border border-gray-300 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                        >
                            <ChevronRight size={18} />
                        </button>
                    </div>
                </div>
            </div>

            {selectedApplication && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-xl">
                        <div className="sticky top-0 flex items-center justify-between border-b border-gray-200 bg-white p-5">
                            <div>
                                <h2 className="text-lg font-bold text-gray-900">
                                    Application Details
                                </h2>
                                <p className="text-sm text-gray-500">
                                    {selectedApplication.applicationNumber}
                                </p>
                            </div>

                            <button
                                onClick={() => setSelectedApplication(null)}
                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-6 p-5">
                            <section>
                                <h3 className="mb-3 font-semibold text-gray-900">
                                    Applicant Information
                                </h3>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <Detail label="Full Name">
                                        {selectedApplication.firstName}{" "}
                                        {selectedApplication.otherNames || ""}{" "}
                                        {selectedApplication.lastName}
                                    </Detail>
                                    <Detail label="Email">
                                        {selectedApplication.email}
                                    </Detail>
                                    <Detail label="Phone">
                                        {selectedApplication.phone}
                                    </Detail>
                                    <Detail label="Date of Birth">
                                        {selectedApplication.dateOfBirth
                                            ? formatDate(selectedApplication.dateOfBirth)
                                            : "Not provided"}
                                    </Detail>
                                    <Detail label="Gender">
                                        {selectedApplication.gender || "Not provided"}
                                    </Detail>
                                    <Detail label="Nationality">
                                        {selectedApplication.nationality || "Not provided"}
                                    </Detail>
                                    <Detail label="Address">
                                        {selectedApplication.address || "Not provided"}
                                    </Detail>
                                </div>
                            </section>

                            <section className="border-t border-gray-200 pt-5">
                                <h3 className="mb-3 font-semibold text-gray-900">
                                    Programme Information
                                </h3>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <Detail label="Programme">
                                        {selectedApplication.programme.name}
                                    </Detail>
                                    <Detail label="Programme Code">
                                        {selectedApplication.programme.code}
                                    </Detail>
                                    <Detail label="Qualification">
                                        {selectedApplication.programme.qualification}
                                    </Detail>
                                    <Detail label="Admission Cycle">
                                        {selectedApplication.admissionCycle.name}
                                    </Detail>
                                </div>
                            </section>

                            <section className="border-t border-gray-200 pt-5">
                                <h3 className="mb-3 font-semibold text-gray-900">
                                    Submitted Requirements
                                </h3>
                                {(() => {
                                    const summary = getDocumentReviewSummary(
                                        selectedApplication.requirementResponses
                                    );

                                    return (
                                        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                            <div className="rounded-lg bg-gray-50 p-3">
                                                <p className="text-xs text-gray-500">Total Documents</p>
                                                <p className="mt-1 text-2xl font-bold text-gray-900">
                                                    {summary.total}
                                                </p>
                                            </div>

                                            <div className="rounded-lg bg-green-50 p-3">
                                                <p className="text-xs text-green-700">Approved</p>
                                                <p className="mt-1 text-2xl font-bold text-green-700">
                                                    {summary.approved}
                                                </p>
                                            </div>

                                            <div className="rounded-lg bg-red-50 p-3">
                                                <p className="text-xs text-red-700">Rejected</p>
                                                <p className="mt-1 text-2xl font-bold text-red-700">
                                                    {summary.rejected}
                                                </p>
                                            </div>

                                            <div className="rounded-lg bg-yellow-50 p-3">
                                                <p className="text-xs text-yellow-700">Pending</p>
                                                <p className="mt-1 text-2xl font-bold text-yellow-700">
                                                    {summary.pending}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })()}

                                {selectedApplication.requirementResponses.length === 0 ? (
                                    <p className="text-sm text-gray-500">
                                        No additional requirements were submitted.
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        {selectedApplication.requirementResponses.map((response) => {
                                            const isFile =
                                                response.requirementType === "FILE" ||
                                                response.requirementType === "MULTIPLE_FILES";

                                            const files = isFile
                                                ? getStoredFiles(response.value)
                                                : [];

                                            return (
                                                <div
                                                    key={response.id}
                                                    className="rounded-lg border border-gray-200 p-3"
                                                >
                                                    <p className="text-sm font-medium text-gray-800">
                                                        {response.requirementName}
                                                    </p>

                                                    {isFile ? (
                                                        files.length > 0 ? (
                                                            <div className="mt-3 space-y-2">
                                                                {files.map((file, index) => (
                                                                    <div
                                                                        key={`${response.id}-${index}`}
                                                                        className="flex flex-col gap-2 rounded-lg bg-gray-50 p-3 sm:flex-row sm:items-center sm:justify-between"
                                                                    >
                                                                        <div className="min-w-0">
                                                                            <p className="break-all text-sm font-medium text-gray-700">
                                                                                {file.originalName}
                                                                            </p>
                                                                            <p className="text-xs text-gray-500">
                                                                                {file.mimeType} ·{" "}
                                                                                {(file.size / 1024 / 1024).toFixed(2)} MB
                                                                            </p>
                                                                        </div>

                                                                        <a
                                                                            href={`/api/institutions/${encodeURIComponent(slug)}/applications/${selectedApplication.id}/documents/${response.id}?file=${index}`}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-center text-xs font-medium text-white hover:bg-blue-700"
                                                                        >
                                                                            View Document
                                                                        </a>

                                                                    
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        ) : (
                                                            <p className="mt-1 text-sm text-gray-500">
                                                                No uploaded document found.
                                                            </p>
                                                        )
                                                    ) : (
                                                        <p className="mt-1 break-words text-sm text-gray-600">
                                                            {response.value || "No response provided"}
                                                        </p>
                                                    )}

                                                    {isFile && files.length > 0 && (
                                                        <div className="mt-4 border-t border-gray-200 pt-4">
                                                            <div className="mb-3 flex items-center justify-between">
                                                                <p className="text-sm font-semibold text-gray-800">
                                                                    Document Review
                                                                </p>

                                                                {reviewingResponseId !== response.id && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setReviewingResponseId(response.id);
                                                                            setReviewStatus(response.reviewStatus || "PENDING");
                                                                            setReviewComment(response.reviewComment || "");
                                                                        }}
                                                                        className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700"
                                                                    >
                                                                        Review Document
                                                                    </button>
                                                                )}
                                                            </div>

                                                            {reviewingResponseId !== response.id && response.reviewComment && (
                                                                <p className="mb-3 text-sm text-gray-600">
                                                                    <strong>Comment:</strong> {response.reviewComment}
                                                                </p>
                                                            )}

                                                            {reviewingResponseId === response.id && (
                                                                <div className="space-y-3">
                                                                    <div>
                                                                        <label className="mb-1 block text-sm font-medium text-gray-700">
                                                                            Review Decision
                                                                        </label>

                                                                        <select
                                                                            value={reviewStatus}
                                                                            onChange={(event) => setReviewStatus(event.target.value)}
                                                                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                                                                        >
                                                                            <option value="PENDING">Pending</option>
                                                                            <option value="APPROVED">Approved</option>
                                                                            <option value="REJECTED">Rejected</option>
                                                                        </select>
                                                                    </div>

                                                                    <div>
                                                                        <label className="mb-1 block text-sm font-medium text-gray-700">
                                                                            Review Comment
                                                                        </label>

                                                                        <textarea
                                                                            value={reviewComment}
                                                                            onChange={(event) => setReviewComment(event.target.value)}
                                                                            rows={3}
                                                                            placeholder="Enter comments about this document..."
                                                                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                                                                        />
                                                                    </div>

                                                                    <div className="flex gap-2">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleDocumentReview(response.id)}
                                                                            disabled={savingReview}
                                                                            className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                                                                        >
                                                                            {savingReview ? "Saving..." : "Save Review"}
                                                                        </button>

                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setReviewingResponseId("")}
                                                                            disabled={savingReview}
                                                                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                                                        >
                                                                            Cancel
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}

                                                    <p className="mt-2 text-xs text-gray-500">
                                                        Review status:{" "}
                                                        {response.reviewStatus.replaceAll("_", " ")}
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </section>

                            <section className="border-t border-gray-200 pt-5">
                                <h3 className="mb-3 font-semibold text-gray-900">
                                    Application Status
                                </h3>

                                <p className="mb-3 text-sm text-gray-700">
                                    Current status:{" "}
                                    <span className="font-semibold">
                                        {selectedApplication.status.replaceAll("_", " ")}
                                    </span>
                                </p>

                                {(() => {
                                    const eligibility = getAcceptanceEligibility(
                                        selectedApplication.requirementResponses
                                    );

                                    if (eligibility.canAccept) return null;

                                    return (
                                        <div className="mb-4 rounded-lg border border-yellow-200 bg-yellow-50 p-4">
                                            <p className="text-sm font-semibold text-yellow-800">
                                                Application acceptance is currently restricted.
                                            </p>

                                            <p className="mt-1 text-sm text-yellow-700">
                                                The following required documents must be approved:
                                            </p>

                                            <ul className="mt-2 list-inside list-disc text-sm text-yellow-700">
                                                {eligibility.unapprovedDocuments.map((document) => (
                                                    <li key={document.id}>
                                                        {document.requirementName} —{" "}
                                                        {document.reviewStatus.replaceAll("_", " ")}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    );
                                })()}

                                <div className="flex flex-col gap-3 sm:flex-row">
                                    <select
                                        value={newStatus}
                                        onChange={(event) => setNewStatus(event.target.value)}
                                        className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                                    >
                                        <option value="">Select new status</option>

                                        {(
                                            {
                                                SUBMITTED: ["UNDER_REVIEW", "WITHDRAWN"],
                                                UNDER_REVIEW: [
                                                    "SHORTLISTED",
                                                    "WAITLISTED",
                                                    "OFFERED",
                                                    "REJECTED",
                                                    "WITHDRAWN",
                                                ],
                                                SHORTLISTED: [
                                                    "WAITLISTED",
                                                    "OFFERED",
                                                    "REJECTED",
                                                    "WITHDRAWN",
                                                ],
                                                WAITLISTED: ["OFFERED", "REJECTED", "WITHDRAWN"],
                                                OFFERED: ["ACCEPTED", "DECLINED"],
                                            }[selectedApplication.status] || []
                                        ).map((status) => {
                                            const eligibility = getAcceptanceEligibility(
                                                selectedApplication.requirementResponses
                                            );

                                            return (
                                                <option
                                                    key={status}
                                                    value={status}
                                                    disabled={status === "ACCEPTED" && !eligibility.canAccept}
                                                >
                                                    {status.replaceAll("_", " ")}
                                                    {status === "ACCEPTED" && !eligibility.canAccept
                                                        ? " (Documents Pending)"
                                                        : ""}
                                                </option>
                                            );
                                        })}
                                    </select>

                                    <button
                                        onClick={handleStatusUpdate}
                                        disabled={!newStatus || updatingStatus}
                                        className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                                    >
                                        {updatingStatus ? "Updating..." : "Update Status"}
                                    </button>
                                </div>
                            </section>

                            {selectedApplication.status === "ACCEPTED" && (
                                <section className="border-t border-gray-200 pt-5">
                                    <h3 className="mb-3 font-semibold text-gray-900">
                                        Student Registration
                                    </h3>

                                    <p className="mb-3 text-sm text-gray-600">
                                        Convert this accepted applicant into a student record.
                                        The applicant's existing programme and personal details will
                                        be used.
                                    </p>

                                    <div className="space-y-3">
                                        <div>
                                            <label className="mb-1 block text-sm font-medium text-gray-700">
                                                Student Number
                                            </label>
                                            <input
                                                type="text"
                                                value={conversionStudentNumber}
                                                onChange={(event) =>
                                                    setConversionStudentNumber(event.target.value.toUpperCase())
                                                }
                                                placeholder="Enter student number"
                                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                                            />
                                        </div>

                                        {conversionError && (
                                            <p className="text-sm text-red-600">{conversionError}</p>
                                        )}

                                        {conversionMessage && (
                                            <p className="text-sm text-green-600">{conversionMessage}</p>
                                        )}

                                        <button
                                            type="button"
                                            disabled={!conversionStudentNumber.trim() || convertingApplication}
                                            className="rounded-lg bg-green-600 px-5 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                                        >
                                            {convertingApplication
                                                ? "Converting..."
                                                : "Convert to Student"}
                                        </button>
                                    </div>
                                </section>
                            )}

                            {selectedApplication.status === "ACCEPTED" && (
                                <section className="rounded-xl border border-green-200 bg-green-50 p-5">
                                    {selectedApplication.student ? (
                                        <>
                                            <h3 className="font-semibold text-green-900">
                                                Student Record Created
                                            </h3>

                                            <p className="mt-2 text-sm text-green-800">
                                                This application has already been converted.
                                            </p>

                                            <p className="mt-2 text-sm font-medium text-gray-800">
                                                Student Number: {selectedApplication.student.studentNumber}
                                            </p>

                                            <a
                                                href={`/institution/${slug}/students/${selectedApplication.student.id}`}
                                                className="mt-3 inline-flex items-center rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
                                            >
                                                View Student Profile
                                            </a>
                                        </>
                                    ) : (
                                        <>
                                            <div className="mb-3">
                                                <h3 className="font-semibold text-green-900">
                                                    Convert to Student
                                                </h3>

                                                <p className="mt-1 text-sm text-green-800">
                                                    Create a student record using this accepted admission application.
                                                </p>
                                            </div>

                                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                                Student Number
                                            </label>

                                            <input
                                                type="text"
                                                value={conversionStudentNumber}
                                                onChange={(e) =>
                                                    setConversionStudentNumber(e.target.value)
                                                }
                                                placeholder="Enter student number"
                                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                            />

                                            {conversionError && (
                                                <p className="mt-2 text-sm text-red-600">
                                                    {conversionError}
                                                </p>
                                            )}

                                            {conversionMessage && (
                                                <p className="mt-2 text-sm text-green-700">
                                                    {conversionMessage}
                                                </p>
                                            )}

                                            <button
                                                type="button"
                                                onClick={handleConvertToStudent}
                                                disabled={
                                                    convertingApplication ||
                                                    !conversionStudentNumber.trim()
                                                }
                                                className="mt-4 inline-flex items-center rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                {convertingApplication
                                                    ? "Converting..."
                                                    : "Convert to Student"}
                                            </button>
                                        </>
                                    )}
                                </section>
                            )}

                            <section className="border-t border-gray-200 pt-5">
                                <div className="mb-4 flex items-center justify-between">
                                    <h3 className="font-semibold text-gray-900">
                                        Application Decision History
                                    </h3>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            const shouldShow = !showStatusHistory;
                                            setShowStatusHistory(shouldShow);

                                            if (shouldShow) {
                                                loadStatusHistory(selectedApplication.id);
                                            }
                                        }}
                                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                    >
                                        {showStatusHistory ? "Hide History" : "View History"}
                                    </button>
                                </div>

                                {showStatusHistory && (
                                    <div className="space-y-4">
                                        {loadingHistory ? (
                                            <p className="text-sm text-gray-500">
                                                Loading decision history...
                                            </p>
                                        ) : statusHistory.length === 0 ? (
                                            <p className="text-sm text-gray-500">
                                                No decision history is available for this application.
                                            </p>
                                        ) : (
                                            <div className="space-y-4">
                                                {statusHistory.map((item) => (
                                                    <div
                                                        key={item.id}
                                                        className="rounded-lg border border-gray-200 p-4"
                                                    >
                                                        <div className="flex flex-wrap items-center gap-2 text-sm">
                                                            <span className="font-medium text-gray-700">
                                                                {item.previousStatus.replaceAll("_", " ")}
                                                            </span>

                                                            <span className="text-gray-400">→</span>

                                                            <span className="font-semibold text-blue-700">
                                                                {item.newStatus.replaceAll("_", " ")}
                                                            </span>
                                                        </div>

                                                        <p className="mt-2 text-sm text-gray-600">
                                                            Changed by:{" "}
                                                            <span className="font-medium">
                                                                {item.changedBy.firstName}{" "}
                                                                {item.changedBy.lastName}
                                                            </span>
                                                        </p>

                                                        <p className="mt-1 text-xs text-gray-500">
                                                            {new Date(item.createdAt).toLocaleString()}
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </section>
                            <section className="border-t border-gray-200 pt-5">
                                <div className="mb-4 flex items-center justify-between">
                                    <div>
                                        <h3 className="font-semibold text-gray-900">
                                            Internal Review Notes
                                        </h3>
                                        <p className="mt-1 text-sm text-gray-500">
                                            Private notes visible only to authorised admissions staff.
                                        </p>
                                    </div>

                                    <button
                                        onClick={() => {
                                            const shouldShow = !showReviewNotes;
                                            setShowReviewNotes(shouldShow);

                                            if (shouldShow) {
                                                loadReviewNotes(selectedApplication.id);
                                            }
                                        }}
                                        className="text-sm font-medium text-blue-600 hover:text-blue-800"
                                    >
                                        {showReviewNotes ? "Hide Notes" : "View Notes"}
                                    </button>
                                </div>

                                {showReviewNotes && (
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <textarea
                                                value={newReviewNote}
                                                onChange={(e) => setNewReviewNote(e.target.value)}
                                                rows={4}
                                                maxLength={5000}
                                                placeholder="Enter an internal review note..."
                                                className="w-full rounded-lg border border-gray-300 p-3 text-sm focus:border-blue-500 focus:outline-none"
                                            />

                                            <div className="flex justify-end">
                                                <button
                                                    onClick={handleAddReviewNote}
                                                    disabled={!newReviewNote.trim() || savingNote}
                                                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {savingNote ? "Saving..." : "Add Note"}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="space-y-3">
                                            {loadingNotes ? (
                                                <p className="text-sm text-gray-500">
                                                    Loading review notes...
                                                </p>
                                            ) : reviewNotes.length === 0 ? (
                                                <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                                                    No internal review notes have been added.
                                                </p>
                                            ) : (
                                                reviewNotes.map((note) => (
                                                    <div
                                                        key={note.id}
                                                        className="rounded-lg border border-gray-200 bg-gray-50 p-4"
                                                    >
                                                        <p className="whitespace-pre-wrap text-sm text-gray-800">
                                                            {note.note}
                                                        </p>

                                                        <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-gray-500">
                                                            <span>
                                                                {note.createdBy.firstName}{" "}
                                                                {note.createdBy.lastName}
                                                            </span>

                                                            <span>
                                                                {new Date(note.createdAt).toLocaleString()}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}
                            </section>
                            <section className="border-t border-gray-200 pt-5">
                                <div className="mb-4 flex items-center justify-between">
                                    <div>
                                        <h3 className="font-semibold text-gray-900">
                                            Communication History
                                        </h3>
                                        <p className="mt-1 text-sm text-gray-500">
                                            Record emails, phone calls, SMS and other applicant communications.
                                        </p>
                                    </div>

                                    <button
                                        onClick={() => {
                                            const shouldShow = !showCommunications;
                                            setShowCommunications(shouldShow);

                                            if (shouldShow) {
                                                loadCommunications(selectedApplication.id);
                                            }
                                        }}
                                        className="text-sm font-medium text-blue-600 hover:text-blue-800"
                                    >
                                        {showCommunications ? "Hide History" : "View History"}
                                    </button>
                                </div>

                                {showCommunications && (
                                    <div className="space-y-5">
                                        <div className="rounded-lg border border-gray-200 p-4 space-y-4">
                                            <h4 className="font-medium text-gray-800">
                                                Record New Communication
                                            </h4>

                                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                <div>
                                                    <label className="mb-1 block text-sm font-medium">
                                                        Communication Type
                                                    </label>
                                                    <select
                                                        value={communicationForm.type}
                                                        onChange={(e) =>
                                                            setCommunicationForm({
                                                                ...communicationForm,
                                                                type: e.target.value,
                                                            })
                                                        }
                                                        className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                                                    >
                                                        <option value="EMAIL">Email</option>
                                                        <option value="PHONE">Phone Call</option>
                                                        <option value="SMS">SMS</option>
                                                        <option value="OTHER">Other</option>
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="mb-1 block text-sm font-medium">
                                                        Direction
                                                    </label>
                                                    <select
                                                        value={communicationForm.direction}
                                                        onChange={(e) =>
                                                            setCommunicationForm({
                                                                ...communicationForm,
                                                                direction: e.target.value,
                                                            })
                                                        }
                                                        className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                                                    >
                                                        <option value="OUTBOUND">Outgoing</option>
                                                        <option value="INBOUND">Incoming</option>
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="mb-1 block text-sm font-medium">
                                                        Subject
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={communicationForm.subject}
                                                        onChange={(e) =>
                                                            setCommunicationForm({
                                                                ...communicationForm,
                                                                subject: e.target.value,
                                                            })
                                                        }
                                                        maxLength={200}
                                                        placeholder="Communication subject"
                                                        className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                                                    />
                                                </div>

                                                <div>
                                                    <label className="mb-1 block text-sm font-medium">
                                                        Date and Time
                                                    </label>
                                                    <input
                                                        type="datetime-local"
                                                        value={communicationForm.contactedAt}
                                                        onChange={(e) =>
                                                            setCommunicationForm({
                                                                ...communicationForm,
                                                                contactedAt: e.target.value,
                                                            })
                                                        }
                                                        className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="mb-1 block text-sm font-medium">
                                                    Message / Communication Details
                                                </label>
                                                <textarea
                                                    value={communicationForm.message}
                                                    onChange={(e) =>
                                                        setCommunicationForm({
                                                            ...communicationForm,
                                                            message: e.target.value,
                                                        })
                                                    }
                                                    rows={4}
                                                    maxLength={10000}
                                                    placeholder="Describe the communication with the applicant..."
                                                    className="w-full rounded-lg border border-gray-300 p-3 text-sm"
                                                />
                                            </div>

                                            <div className="flex justify-end">
                                                <button
                                                    onClick={handleAddCommunication}
                                                    disabled={
                                                        savingCommunication ||
                                                        !communicationForm.message.trim()
                                                    }
                                                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                                                >
                                                    {savingCommunication
                                                        ? "Saving..."
                                                        : "Record Communication"}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="space-y-3">
                                            <h4 className="font-medium text-gray-800">
                                                Previous Communications
                                            </h4>

                                            {loadingCommunications ? (
                                                <p className="text-sm text-gray-500">
                                                    Loading communication history...
                                                </p>
                                            ) : communications.length === 0 ? (
                                                <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                                                    No communications have been recorded for this application.
                                                </p>
                                            ) : (
                                                communications.map((communication) => (
                                                    <div
                                                        key={communication.id}
                                                        className="rounded-lg border border-gray-200 p-4"
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <div className="flex items-center gap-2">
                                                                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                                                                    {communication.type}
                                                                </span>

                                                                <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                                                                    {communication.direction === "OUTBOUND"
                                                                        ? "Outgoing"
                                                                        : "Incoming"}
                                                                </span>
                                                            </div>

                                                            <span className="text-xs text-gray-500">
                                                                {new Date(
                                                                    communication.contactedAt
                                                                ).toLocaleString()}
                                                            </span>
                                                        </div>

                                                        {communication.subject && (
                                                            <h5 className="mt-3 font-medium text-gray-900">
                                                                {communication.subject}
                                                            </h5>
                                                        )}

                                                        <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
                                                            {communication.message}
                                                        </p>

                                                        <p className="mt-3 text-xs text-gray-500">
                                                            Recorded by:{" "}
                                                            {communication.recordedBy.firstName}{" "}
                                                            {communication.recordedBy.lastName}
                                                        </p>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}
                            </section>
                            <section className="border-t border-gray-200 pt-5">
                                <div className="mb-4 flex items-center justify-between">
                                    <div>
                                        <h3 className="font-semibold text-gray-900">
                                            Application Assignment
                                        </h3>
                                        <p className="mt-1 text-sm text-gray-500">
                                            Assign this application to an admissions officer.
                                        </p>
                                    </div>

                                    <button
                                        onClick={() => {
                                            const shouldShow = !showAssignments;
                                            setShowAssignments(shouldShow);

                                            if (shouldShow) {
                                                loadAssignments(selectedApplication.id);
                                            }
                                        }}
                                        className="text-sm font-medium text-blue-600 hover:text-blue-800"
                                    >
                                        {showAssignments ? "Hide Assignments" : "Manage Assignment"}
                                    </button>
                                </div>

                                {showAssignments && (
                                    <div className="space-y-5">
                                        <div className="rounded-lg border border-gray-200 p-4">
                                            <h4 className="mb-3 font-medium text-gray-800">
                                                Assign Admissions Officer
                                            </h4>

                                            {loadingStaff ? (
                                                <p className="text-sm text-gray-500">
                                                    Loading admissions staff...
                                                </p>
                                            ) : (
                                                <div className="space-y-3">
                                                    <select
                                                        value={selectedStaffId}
                                                        onChange={(e) =>
                                                            setSelectedStaffId(e.target.value)
                                                        }
                                                        className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                                                    >
                                                        <option value="">Select admissions officer</option>

                                                        {admissionsStaff.map((staff) => (
                                                            <option key={staff.id} value={staff.id}>
                                                                {staff.firstName} {staff.lastName} —{" "}
                                                                {staff.role.replace(/_/g, " ")}
                                                            </option>
                                                        ))}
                                                    </select>

                                                    <div className="flex justify-end">
                                                        <button
                                                            onClick={handleAssignApplication}
                                                            disabled={
                                                                savingAssignment ||
                                                                !selectedStaffId ||
                                                                loadingAssignments
                                                            }
                                                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                                                        >
                                                            {savingAssignment
                                                                ? "Assigning..."
                                                                : "Assign Application"}
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <div className="space-y-3">
                                            <h4 className="font-medium text-gray-800">
                                                Assignment History
                                            </h4>

                                            {loadingAssignments ? (
                                                <p className="text-sm text-gray-500">
                                                    Loading assignment history...
                                                </p>
                                            ) : assignments.length === 0 ? (
                                                <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                                                    This application has not been assigned yet.
                                                </p>
                                            ) : (
                                                assignments.map((assignment) => (
                                                    <div
                                                        key={assignment.id}
                                                        className="rounded-lg border border-gray-200 p-4"
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <div>
                                                                <p className="font-medium text-gray-900">
                                                                    {assignment.assignedTo.firstName}{" "}
                                                                    {assignment.assignedTo.lastName}
                                                                </p>

                                                                <p className="text-sm text-gray-500">
                                                                    {assignment.assignedTo.email}
                                                                </p>
                                                            </div>

                                                            <span
                                                                className={`rounded-full px-2.5 py-1 text-xs font-medium ${assignment.unassignedAt
                                                                        ? "bg-gray-100 text-gray-600"
                                                                        : "bg-green-100 text-green-700"
                                                                    }`}
                                                            >
                                                                {assignment.unassignedAt
                                                                    ? "Previous Assignment"
                                                                    : "Currently Assigned"}
                                                            </span>
                                                        </div>

                                                        <div className="mt-3 space-y-1 text-xs text-gray-500">
                                                            <p>
                                                                Assigned:{" "}
                                                                {new Date(
                                                                    assignment.assignedAt
                                                                ).toLocaleString()}
                                                            </p>

                                                            {assignment.unassignedAt && (
                                                                <p>
                                                                    Reassigned:{" "}
                                                                    {new Date(
                                                                        assignment.unassignedAt
                                                                    ).toLocaleString()}
                                                                </p>
                                                            )}

                                                            <p>
                                                                Assigned by:{" "}
                                                                {assignment.assignedBy.firstName}{" "}
                                                                {assignment.assignedBy.lastName}
                                                            </p>
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}
                            </section>
                        </div>

                        <div className="flex justify-end border-t border-gray-200 p-5">
                            <button
                                onClick={() => setSelectedApplication(null)}
                                className="rounded-lg bg-gray-900 px-5 py-2 text-sm font-medium text-white hover:bg-gray-800"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function Detail({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div>
            <p className="text-xs font-medium uppercase text-gray-500">
                {label}
            </p>
            <p className="mt-1 break-words text-sm text-gray-900">
                {children}
            </p>
        </div>
    );
}