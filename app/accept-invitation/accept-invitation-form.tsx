
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    CheckCircle,
    AlertCircle,
    Loader2,
    Mail,
    ShieldCheck,
    UserPlus,
} from "lucide-react";

interface ApiResponse {
    success?: boolean;
    message?: string;
    emailSent?: boolean;
    institution?: {
        name: string;
        slug: string;
    };
    role?: string;
}

export default function AcceptInvitationForm({
    token,
}: {
    token: string;
}) {
    const router = useRouter();

    const [mode, setMode] = useState<"CHOICE" | "REGISTER">("CHOICE");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState<ApiResponse | null>(null);

    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [otherNames, setOtherNames] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    async function handleAccept() {
        if (!token) {
            setError("The invitation link is invalid or missing its token.");
            return;
        }

        setLoading(true);
        setError("");

        try {
            const response = await fetch("/api/accept-invitation", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ token }),
            });

            const data: ApiResponse = await response.json();

            if (!response.ok) {
                setError(data.message || "Unable to accept this invitation.");
                return;
            }

            setSuccess(data);
        } catch {
            setError("A network error occurred. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!token) {
            setError("The invitation link is invalid or missing its token.");
            return;
        }

        setLoading(true);
        setError("");

        try {
            const response = await fetch(
                "/api/accept-invitation/register",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        token,
                        firstName,
                        lastName,
                        otherNames,
                        password,
                        confirmPassword,
                    }),
                }
            );

            const data: ApiResponse = await response.json();

            if (!response.ok) {
                setError(data.message || "Unable to create your account.");
                return;
            }

            setSuccess(data);
        } catch {
            setError("A network error occurred. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    if (success) {
        return (
            <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
                <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
                    <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-5" />

                    <h1 className="text-2xl font-bold text-slate-900">
                        {success.emailSent
                            ? "Registration Successful!"
                            : "Account Created"}
                    </h1>

                    <p className="text-slate-600 mt-3">
                        {success.message}
                    </p>

                    {success.institution && (
                        <p className="text-sm text-slate-500 mt-3">
                            Institution: <strong>{success.institution.name}</strong>
                        </p>
                    )}

                    {success.role && (
                        <p className="text-sm text-slate-500 mt-1">
                            Assigned role: {success.role.replaceAll("_", " ")}
                        </p>
                    )}

                    <Link
                        href="/login"
                        className="inline-flex justify-center w-full mt-7 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg"
                    >
                        Continue to Sign In
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
                <div className="text-center mb-7">
                    <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
                        {mode === "REGISTER" ? (
                            <UserPlus className="w-8 h-8 text-blue-600" />
                        ) : (
                            <Mail className="w-8 h-8 text-blue-600" />
                        )}
                    </div>

                    <h1 className="text-2xl font-bold text-slate-900">
                        Institution Invitation
                    </h1>

                    <p className="text-slate-600 mt-3 text-sm">
                        You have been invited to join an institution on EduSpace.
                    </p>
                </div>

                {!token ? (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
                        This invitation link is invalid or missing its token.
                        Please contact the institution administrator.
                    </div>
                ) : (
                    <>
                        <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-6">
                            <div className="flex gap-3">
                                <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0" />
                                <p className="text-sm text-blue-800">
                                    Your account will be linked to the institution
                                    using the email address that received this invitation.
                                </p>
                            </div>
                        </div>

                        {error && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-5 flex gap-3">
                                <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                                <p className="text-sm text-red-700">{error}</p>
                            </div>
                        )}

                        {mode === "CHOICE" ? (
                            <div className="space-y-3">
                                <button
                                    onClick={handleAccept}
                                    disabled={loading}
                                    className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-3 rounded-lg"
                                >
                                    {loading ? (
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                    ) : (
                                        "I Already Have an Account"
                                    )}
                                </button>

                                <button
                                    onClick={() => {
                                        setError("");
                                        setMode("REGISTER");
                                    }}
                                    className="w-full border border-slate-300 hover:bg-slate-50 text-slate-700 font-medium py-3 rounded-lg"
                                >
                                    Create a New Account
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleRegister} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">
                                        First Name
                                    </label>
                                    <input
                                        required
                                        value={firstName}
                                        onChange={(e) => setFirstName(e.target.value)}
                                        className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">
                                        Last Name
                                    </label>
                                    <input
                                        required
                                        value={lastName}
                                        onChange={(e) => setLastName(e.target.value)}
                                        className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">
                                        Other Names (Optional)
                                    </label>
                                    <input
                                        value={otherNames}
                                        onChange={(e) => setOtherNames(e.target.value)}
                                        className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">
                                        Password
                                    </label>
                                    <input
                                        type="password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm"
                                    />
                                    <p className="text-xs text-slate-500 mt-1">
                                        At least 12 characters, including uppercase,
                                        lowercase and a number.
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">
                                        Confirm Password
                                    </label>
                                    <input
                                        type="password"
                                        required
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-3 rounded-lg"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            Creating Account...
                                        </>
                                    ) : (
                                        "Create Account"
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setMode("CHOICE");
                                        setError("");
                                    }}
                                    className="w-full text-sm text-slate-600 hover:text-blue-600"
                                >
                                    Back
                                </button>
                            </form>
                        )}
                    </>
                )}

                <div className="text-center mt-6 text-sm text-slate-500">
                    Already have an account?{" "}
                    <Link
                        href="/login"
                        className="text-blue-600 font-medium hover:underline"
                    >
                        Sign in
                    </Link>
                </div>

                <p className="text-center text-xs text-slate-400 mt-6">
                    EduSpace — Empowering Institutions Through Technology
                </p>
            </div>
        </main>
    );
}
