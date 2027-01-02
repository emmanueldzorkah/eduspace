
"use client";

import { useCallback, useEffect, useState } from "react";
import {
    Users,
    UserPlus,
    Mail,
    Copy,
    RefreshCw,
    CheckCircle,
    Clock,
    XCircle,
    AlertCircle,
} from "lucide-react";

interface Invitation {
    id: string;
    email: string;
    role: string;
    expiresAt: string;
    acceptedAt: string | null;
    revokedAt: string | null;
    createdAt: string;
}

interface Member {
    id: string;
    role: string;
    status: string;
    createdAt: string;
    user: {
        id: string;
        firstName: string;
        lastName: string;
        otherNames: string | null;
        email: string;
        phone: string | null;
        status: string;
        emailVerified: string | null;
    };
}

const roles = [
    { value: "REGISTRAR", label: "Registrar" },
    { value: "DEAN", label: "Dean" },
    { value: "HOD", label: "Head of Department" },
    { value: "LECTURER", label: "Lecturer" },
    { value: "FINANCE_OFFICER", label: "Finance Officer" },
    { value: "ADMISSIONS_OFFICER", label: "Admissions Officer" },
    { value: "LIBRARIAN", label: "Librarian" },
    { value: "STAFF", label: "Other Staff" },
];

function getInvitationStatus(invitation: Invitation) {
    if (invitation.acceptedAt) return "Accepted";
    if (invitation.revokedAt) return "Revoked";
    if (new Date(invitation.expiresAt) <= new Date()) return "Expired";
    return "Pending";
}

export default function PeopleManagement({ slug }: { slug: string }) {
    const [invitations, setInvitations] = useState<Invitation[]>([]);
    const [email, setEmail] = useState("");
    const [role, setRole] = useState("LECTURER");
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [invitationUrl, setInvitationUrl] = useState("");
    const [members, setMembers] = useState<Member[]>([]);
    const [membersLoading, setMembersLoading] = useState(true);
    const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null);
    const [memberSearch, setMemberSearch] = useState("");
    const [memberRoleFilter, setMemberRoleFilter] = useState("ALL");
    const [memberStatusFilter, setMemberStatusFilter] = useState("ALL");
    const [selectedMember, setSelectedMember] = useState<Member | null>(null);
    const [editingProfile, setEditingProfile] = useState(false);
    const [savingProfile, setSavingProfile] = useState(false);

    const [profileForm, setProfileForm] = useState({
        firstName: "",
        otherNames: "",
        lastName: "",
        phone: "",
    });
    const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const membersPerPage = 10;

    function toggleMemberSelection(memberId: string) {
        setSelectedMemberIds((current) =>
            current.includes(memberId)
                ? current.filter((id) => id !== memberId)
                : [...current, memberId]
        );
    }

    function toggleAllMembers() {
        const visibleIds = filteredMembers.map((member) => member.id);

        setSelectedMemberIds((current) =>
            visibleIds.every((id) => current.includes(id))
                ? current.filter((id) => !visibleIds.includes(id))
                : [...new Set([...current, ...visibleIds])]
        );
    }

    async function bulkUpdateMembers(status: "ACTIVE" | "SUSPENDED") {
        if (selectedMemberIds.length === 0) return;

        const action = status === "SUSPENDED" ? "suspend" : "reactivate";

        if (
            !window.confirm(
                `Are you sure you want to ${action} ${selectedMemberIds.length} selected member(s)?`
            )
        ) {
            return;
        }

        setError("");
        setMessage("");

        let successful = 0;
        let failed = 0;

        for (const memberId of selectedMemberIds) {
            try {
                const response = await fetch(
                    `/api/institutions/${slug}/members/${memberId}`,
                    {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ status }),
                    }
                );

                if (response.ok) {
                    successful++;
                } else {
                    failed++;
                }
            } catch {
                failed++;
            }
        }

        await loadMembers();
        setSelectedMemberIds([]);

        setMessage(`${successful} member(s) updated successfully.`);

        if (failed > 0) {
            setError(`${failed} member(s) could not be updated.`);
        }
    }

    const apiUrl = `/api/institutions/${slug}/invitations`;

    const loadInvitations = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await fetch(apiUrl);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load invitations.");
            }

            setInvitations(data.invitations || []);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load invitations."
            );
        } finally {
            setLoading(false);
        }
    }, [apiUrl]);

    const loadMembers = useCallback(async () => {
        setMembersLoading(true);

        try {
            const response = await fetch(
                `/api/institutions/${slug}/members`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load members.");
            }

            setMembers(data.members || []);
        } catch (err) {
            console.error("Load members error:", err);
        } finally {
            setMembersLoading(false);
        }
    }, [slug]);

    async function updateMember(
        memberId: string,
        updates: { role?: string; status?: string }
    ) {
        setUpdatingMemberId(memberId);
        setError("");
        setMessage("");

        try {
            const response = await fetch(
                `/api/institutions/${slug}/members/${memberId}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(updates),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to update member.");
            }

            setMessage(data.message || "Member updated successfully.");
            await loadMembers();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to update member."
            );
        } finally {
            setUpdatingMemberId(null);
        }
    }
    function startEditingProfile(member: Member) {
        setProfileForm({
            firstName: member.user.firstName,
            otherNames: member.user.otherNames || "",
            lastName: member.user.lastName,
            phone: member.user.phone || "",
        });

        setEditingProfile(true);
    }

    async function saveMemberProfile() {
        if (!selectedMember) return;

        setSavingProfile(true);
        setError("");
        setMessage("");

        try {
            const response = await fetch(
                `/api/institutions/${slug}/members/${selectedMember.id}/profile`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(profileForm),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to update profile.");
            }

            await loadMembers();

            setSelectedMember((previous) =>
                previous
                    ? {
                        ...previous,
                        user: {
                            ...previous.user,
                            ...data.user,
                        },
                    }
                    : null
            );

            setEditingProfile(false);
            setMessage("Member profile updated successfully.");
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Failed to update member profile."
            );
        } finally {
            setSavingProfile(false);
        }
    }

    function exportMembersToCSV() {
        const headers = [
            "First Name",
            "Other Names",
            "Last Name",
            "Email",
            "Phone",
            "Role",
            "Membership Status",
            "Account Status",
            "Email Verified",
            "Date Joined",
        ];

        const rows = filteredMembers.map((member) => [
            member.user.firstName,
            member.user.otherNames || "",
            member.user.lastName,
            member.user.email,
            member.user.phone || "",
            member.role,
            member.status,
            member.user.status,
            member.user.emailVerified ? "Yes" : "No",
            new Date(member.createdAt).toLocaleDateString(),
        ]);

        const escapeCSV = (value: string) =>
            `"${value.replace(/"/g, '""')}"`;

        const csvContent = [
            headers,
            ...rows,
        ]
            .map((row) => row.map(escapeCSV).join(","))
            .join("\r\n");

        const blob = new Blob(["\uFEFF" + csvContent], {
            type: "text/csv;charset=utf-8;",
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "eduspace-institution-members.csv";
        link.click();

        URL.revokeObjectURL(url);
    }

    useEffect(() => {
        loadInvitations();
        loadMembers();
    }, [loadInvitations, loadMembers]);

    async function handleInvite(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        setSending(true);
        setError("");
        setMessage("");
        setInvitationUrl("");

        try {
            const response = await fetch(apiUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ email, role }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to send invitation."
                );
            }

            setMessage(data.message || "Invitation created successfully.");
            setInvitationUrl(data.invitationUrl || "");
            setEmail("");
            setRole("LECTURER");

            await loadInvitations();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to create invitation."
            );
        } finally {
            setSending(false);
        }
    }

    async function copyInvitationLink() {
        try {
            await navigator.clipboard.writeText(invitationUrl);
            setMessage("Invitation link copied successfully.");
        } catch {
            setError("Unable to copy the invitation link.");
        }
    }

    const pendingCount = invitations.filter(
        (item) => getInvitationStatus(item) === "Pending"
    ).length;

    const acceptedCount = invitations.filter(
        (item) => getInvitationStatus(item) === "Accepted"
    ).length;

    const filteredMembers = members.filter((member) => {
    const search = memberSearch.toLowerCase().trim();

    const fullName = [
        member.user.firstName,
        member.user.otherNames,
        member.user.lastName,
    ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

    const matchesSearch =
        !search ||
        fullName.includes(search) ||
        member.user.email.toLowerCase().includes(search);

    const matchesRole =
        memberRoleFilter === "ALL" ||
        member.role === memberRoleFilter;

    const matchesStatus =
        memberStatusFilter === "ALL" ||
        member.status === memberStatusFilter;

    return matchesSearch && matchesRole && matchesStatus;
});
    const totalPages = Math.ceil(filteredMembers.length / membersPerPage);

    const paginatedMembers = filteredMembers.slice(
        (currentPage - 1) * membersPerPage,
        currentPage * membersPerPage
    );


    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        People Management
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Manage staff invitations and institution membership.
                    </p>
                </div>

                <button
                    onClick={loadInvitations}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 border border-slate-300 rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">
                            Total Invitations
                        </p>
                        <Users className="text-blue-600" size={21} />
                    </div>
                    <p className="text-3xl font-bold text-slate-900 mt-3">
                        {invitations.length}
                    </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">
                            Pending Invitations
                        </p>
                        <Clock className="text-amber-600" size={21} />
                    </div>
                    <p className="text-3xl font-bold text-slate-900 mt-3">
                        {pendingCount}
                    </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">
                            Accepted Invitations
                        </p>
                        <CheckCircle className="text-green-600" size={21} />
                    </div>
                    <p className="text-3xl font-bold text-slate-900 mt-3">
                        {acceptedCount}
                    </p>
                </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                        <UserPlus className="text-blue-600" size={21} />
                    </div>
                    <div>
                        <h2 className="font-semibold text-slate-900">
                            Invite Staff
                        </h2>
                        <p className="text-sm text-slate-500">
                            Invite someone to join your institution.
                        </p>
                    </div>
                </div>

                <form onSubmit={handleInvite} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">
                                Email Address
                            </label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="staff@example.com"
                                className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">
                                Assign Role
                            </label>
                            <select
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                {roles.map((item) => (
                                    <option key={item.value} value={item.value}>
                                        {item.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={sending}
                        className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-5 py-3 rounded-lg text-sm font-medium"
                    >
                        <Mail size={17} />
                        {sending ? "Creating Invitation..." : "Create Invitation"}
                    </button>
                </form>

                {error && (
                    <div className="mt-5 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex gap-2">
                        <AlertCircle size={18} className="shrink-0" />
                        {error}
                    </div>
                )}

                {message && (
                    <div className="mt-5 p-4 rounded-lg bg-green-50 border border-green-200 text-green-700 text-sm">
                        {message}
                    </div>
                )}

                {invitationUrl && (
                    <div className="mt-5 p-4 rounded-lg bg-blue-50 border border-blue-200">
                        <p className="text-sm font-semibold text-blue-900">
                            Invitation Link
                        </p>
                        <p className="text-xs text-blue-700 mt-1 mb-3">
                            Copy and share this link with the invited person.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-2">
                            <input
                                readOnly
                                value={invitationUrl}
                                className="flex-1 min-w-0 bg-white border border-blue-200 rounded-lg px-3 py-2 text-xs"
                            />
                            <button
                                type="button"
                                onClick={copyInvitationLink}
                                className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm"
                            >
                                <Copy size={15} />
                                Copy Link
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-6 border-b border-slate-200">
                    <h2 className="font-semibold text-slate-900">
                        Staff Invitations
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                        View invitations issued to prospective staff members.
                    </p>
                </div>

                {loading ? (
                    <div className="p-10 text-center text-slate-500 text-sm">
                        Loading invitations...
                    </div>
                ) : invitations.length === 0 ? (
                    <div className="p-10 text-center">
                        <Users className="mx-auto text-slate-300 mb-3" size={35} />
                        <p className="font-medium text-slate-700">
                            No invitations yet
                        </p>
                        <p className="text-sm text-slate-500 mt-1">
                            Invitations you create will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 text-slate-500">
                                <tr>
                                    <th className="px-6 py-4 font-medium">Email</th>
                                    <th className="px-6 py-4 font-medium">Role</th>
                                    <th className="px-6 py-4 font-medium">Date Invited</th>
                                    <th className="px-6 py-4 font-medium">Expires</th>
                                    <th className="px-6 py-4 font-medium">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {invitations.map((invitation) => {
                                    const status = getInvitationStatus(invitation);

                                    return (
                                        <tr key={invitation.id}>
                                            <td className="px-6 py-4 font-medium text-slate-800">
                                                {invitation.email}
                                            </td>
                                            <td className="px-6 py-4 text-slate-600">
                                                {invitation.role.replaceAll("_", " ")}
                                            </td>
                                            <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                                                {new Date(invitation.createdAt).toLocaleDateString()}
                                            </td>
                                            <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                                                {new Date(invitation.expiresAt).toLocaleDateString()}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span
                                                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${status === "Accepted"
                                                            ? "bg-green-50 text-green-700"
                                                            : status === "Pending"
                                                                ? "bg-amber-50 text-amber-700"
                                                                : "bg-slate-100 text-slate-600"
                                                        }`}
                                                >
                                                    {status === "Accepted" ? (
                                                        <CheckCircle size={13} />
                                                    ) : status === "Pending" ? (
                                                        <Clock size={13} />
                                                    ) : (
                                                        <XCircle size={13} />
                                                    )}
                                                    {status}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="font-semibold text-slate-900">
                            Institution Members
                        </h2>
                        <p className="text-sm text-slate-500 mt-1">
                            View staff and other members registered under this institution.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={exportMembersToCSV}
                        disabled={filteredMembers.length === 0}
                        className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white px-4 py-2.5 rounded-lg text-sm font-medium"
                    >
                        Export CSV
                    </button>
                </div>

                {selectedMemberIds.length > 0 && (
                    <div className="px-6 py-4 bg-blue-50 border-b border-blue-100 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm font-medium text-blue-900">
                            {selectedMemberIds.length} member(s) selected
                        </p>

                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => bulkUpdateMembers("ACTIVE")}
                                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium"
                            >
                                Reactivate Selected
                            </button>

                            <button
                                type="button"
                                onClick={() => bulkUpdateMembers("SUSPENDED")}
                                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium"
                            >
                                Suspend Selected
                            </button>
                        </div>
                    </div>
                )}

                <div className="p-6 border-b border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
    <input
        type="search"
        value={memberSearch}
        onChange={(e) => setMemberSearch(e.target.value)}
        placeholder="Search by name or email..."
        className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
    />

    <select
        value={memberRoleFilter}
        onChange={(e) => setMemberRoleFilter(e.target.value)}
        className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
    >
        <option value="ALL">All Roles</option>
        <option value="INSTITUTION_ADMIN">Institution Admin</option>
        {roles.map((item) => (
            <option key={item.value} value={item.value}>
                {item.label}
            </option>
        ))}
        <option value="STUDENT">Student</option>
    </select>

    <select
        value={memberStatusFilter}
        onChange={(e) => setMemberStatusFilter(e.target.value)}
        className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
    >
        <option value="ALL">All Membership Statuses</option>
        <option value="ACTIVE">Active</option>
        <option value="SUSPENDED">Suspended</option>
        <option value="INVITED">Invited</option>
        <option value="LEFT">Left</option>
    </select>
</div>

                {membersLoading ? (
                    <div className="p-10 text-center text-slate-500 text-sm">
                        Loading members...
                    </div>
                ) : filteredMembers.length === 0 ? (
    <div className="p-10 text-center">
        <Users className="mx-auto text-slate-300 mb-3" size={35} />
        <p className="font-medium text-slate-700">
            No matching members found
        </p>
        <p className="text-sm text-slate-500 mt-1">
            Try changing your search or filters.
        </p>
    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 text-slate-500">
    <tr>
        <th className="px-6 py-4">
            <input
                type="checkbox"
                checked={
                    filteredMembers.length > 0 &&
                    filteredMembers.every((member) =>
                        selectedMemberIds.includes(member.id)
                    )
                }
                onChange={toggleAllMembers}
                className="h-4 w-4 rounded border-slate-300"
                title="Select all visible members"
            />
        </th>
        <th className="px-6 py-4 font-medium">Name</th>
                                    <th className="px-6 py-4 font-medium">Email</th>
                                    <th className="px-6 py-4 font-medium">Phone</th>
                                    <th className="px-6 py-4 font-medium">Role</th>
                                    <th className="px-6 py-4 font-medium">Membership</th>
                                    <th className="px-6 py-4 font-medium">Account</th>
                                    <th className="px-6 py-4 font-medium">Actions</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                        {paginatedMembers.map((member) => (
                                            <tr key={member.id}>
                                                <td className="px-6 py-4">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedMemberIds.includes(member.id)}
                                                        onChange={() => toggleMemberSelection(member.id)}
                                                        className="h-4 w-4 rounded border-slate-300"
                                                        aria-label={`Select ${member.user.firstName} ${member.user.lastName}`}
                                                    />
                                                </td>

                                                <td className="px-6 py-4 font-medium text-slate-800 whitespace-nowrap">
                                            {[
                                                member.user.firstName,
                                                member.user.otherNames,
                                                member.user.lastName,
                                            ].filter(Boolean).join(" ")}
                                        </td>

                                        <td className="px-6 py-4 text-slate-600">
                                            {member.user.email}
                                        </td>

                                        <td className="px-6 py-4 text-slate-600">
                                            {member.user.phone || "—"}
                                        </td>

                                        <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                                            {member.role.replaceAll("_", " ")}
                                        </td>

                                        <td className="px-6 py-4">
                                            <span className="rounded-full px-3 py-1 text-xs font-medium bg-blue-50 text-blue-700">
                                                {member.status}
                                            </span>
                                        </td>

                                        <td className="px-6 py-4">
                                            <span className={`rounded-full px-3 py-1 text-xs font-medium ${member.user.status === "ACTIVE"
                                                    ? "bg-green-50 text-green-700"
                                                    : "bg-red-50 text-red-700"
                                                }`}>
                                                {member.user.status}
                                            </span>
                                        </td>

                                        <td className="px-6 py-4">
                                           <button
                                               type="button"
                                               onClick={() => setSelectedMember(member)}
                                               className="text-blue-600 hover:text-blue-800 font-medium mr-3"
                                           >
                                               View Details
                                           </button>
                                            <button
                                                type="button"
                                                disabled={updatingMemberId === member.id}
                                                onClick={() => {
                                                    const newRole = window.prompt(
                                                        "Enter the new role:\nREGISTRAR, DEAN, HOD, LECTURER, FINANCE_OFFICER, ADMISSIONS_OFFICER, LIBRARIAN, STAFF, STUDENT, INSTITUTION_ADMIN",
                                                        member.role
                                                    );

                                                    if (newRole && newRole !== member.role) {
                                                        updateMember(member.id, {
                                                            role: newRole.trim().toUpperCase(),
                                                        });
                                                    }
                                                }}
                                                className="text-blue-600 hover:text-blue-800 font-medium disabled:opacity-50"
                                            >
                                                {updatingMemberId === member.id ? "Updating..." : "Change Role"}
                                            </button>

                                            <button
                                                type="button"
                                                disabled={updatingMemberId === member.id}
                                                onClick={() => {
                                                    const newStatus =
                                                        member.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";

                                                    if (
                                                        window.confirm(
                                                            `Are you sure you want to ${newStatus === "SUSPENDED" ? "suspend" : "reactivate"
                                                            } this member?`
                                                        )
                                                    ) {
                                                        updateMember(member.id, { status: newStatus });
                                                    }
                                                }}
                                                className="ml-3 text-amber-600 hover:text-amber-800 font-medium disabled:opacity-50"
                                            >
                                                {member.status === "ACTIVE" ? "Suspend" : "Reactivate"}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                                <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100">
                                    <p className="text-sm text-slate-500">
                                        Showing {filteredMembers.length === 0 ? 0 : (currentPage - 1) * membersPerPage + 1}
                                        {"–"}
                                        {Math.min(currentPage * membersPerPage, filteredMembers.length)}
                                        {" of "}
                                        {filteredMembers.length} members
                                    </p>

                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                                            disabled={currentPage === 1}
                                            className="px-3 py-2 text-sm border rounded-lg disabled:opacity-40"
                                        >
                                            Previous
                                        </button>

                                        <span className="px-3 py-2 text-sm text-slate-600">
                                            Page {currentPage} of {Math.max(totalPages, 1)}
                                        </span>

                                        <button
                                            type="button"
                                            onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                                            disabled={currentPage >= totalPages || totalPages === 0}
                                            className="px-3 py-2 text-sm border rounded-lg disabled:opacity-40"
                                        >
                                            Next
                                        </button>
                                    </div>
                                </div>
                    </div>
                )}
            </div>

            {selectedMember && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
                        <div className="flex items-center justify-between p-6 border-b">
                            <div>
                                <h2 className="text-lg font-semibold text-slate-900">
                                    Member Details
                                </h2>
                                <p className="text-sm text-slate-500 mt-1">
                                    Institution membership information
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedMember(null);
                                    setEditingProfile(false);
                                }}
                                className="text-slate-500 hover:text-slate-800 text-xl"
                            >
                                ×
                            </button>
                        </div>

                        <div className="p-6 space-y-5">
                            {editingProfile ? (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">
                                            First Name
                                        </label>
                                        <input
                                            type="text"
                                            value={profileForm.firstName}
                                            onChange={(e) =>
                                                setProfileForm({ ...profileForm, firstName: e.target.value })
                                            }
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">
                                            Other Names
                                        </label>
                                        <input
                                            type="text"
                                            value={profileForm.otherNames}
                                            onChange={(e) =>
                                                setProfileForm({ ...profileForm, otherNames: e.target.value })
                                            }
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">
                                            Last Name
                                        </label>
                                        <input
                                            type="text"
                                            value={profileForm.lastName}
                                            onChange={(e) =>
                                                setProfileForm({ ...profileForm, lastName: e.target.value })
                                            }
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">
                                            Phone Number
                                        </label>
                                        <input
                                            type="tel"
                                            value={profileForm.phone}
                                            onChange={(e) =>
                                                setProfileForm({ ...profileForm, phone: e.target.value })
                                            }
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2"
                                        />
                                    </div>

                                    <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-lg">
                                        Changes to these details affect this user's profile across EduSpace.
                                    </p>
                                </>
                            ) : (
                                <>
                                    <div>
                                        <p className="text-xs text-slate-500">Full Name</p>
                                        <p className="font-medium text-slate-900">
                                            {[
                                                selectedMember.user.firstName,
                                                selectedMember.user.otherNames,
                                                selectedMember.user.lastName,
                                            ].filter(Boolean).join(" ")}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-slate-500">Email Address</p>
                                        <p className="font-medium text-slate-900">
                                            {selectedMember.user.email}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-slate-500">Phone Number</p>
                                        <p className="font-medium text-slate-900">
                                            {selectedMember.user.phone || "Not provided"}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-slate-500">Institutional Role</p>
                                        <p className="font-medium text-slate-900">
                                            {selectedMember.role.replaceAll("_", " ")}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-slate-500">Membership Status</p>
                                        <p className="font-medium text-slate-900">
                                            {selectedMember.status}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-slate-500">Account Status</p>
                                        <p className="font-medium text-slate-900">
                                            {selectedMember.user.status}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-slate-500">Email Verification</p>
                                        <p className="font-medium text-slate-900">
                                            {selectedMember.user.emailVerified ? "Verified" : "Not verified"}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-slate-500">Date Joined</p>
                                        <p className="font-medium text-slate-900">
                                            {new Date(selectedMember.createdAt).toLocaleDateString()}
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="p-6 border-t bg-slate-50 flex justify-between">
                            {editingProfile ? (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => setEditingProfile(false)}
                                        disabled={savingProfile}
                                        className="text-slate-600 hover:text-slate-900 px-5 py-2.5 text-sm font-medium"
                                    >
                                        Cancel Editing
                                    </button>

                                    <button
                                        type="button"
                                        onClick={saveMemberProfile}
                                        disabled={savingProfile}
                                        className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
                                    >
                                        {savingProfile ? "Saving..." : "Save Changes"}
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                            onClick={() => {
                                                startEditingProfile(selectedMember);
                                        }}
                                        className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium"
                                    >
                                        Edit Profile
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setSelectedMember(null)}
                                        className="border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 px-5 py-2.5 rounded-lg text-sm font-medium"
                                    >
                                        Close
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
