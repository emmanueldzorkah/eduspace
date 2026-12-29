"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, CheckCircle2 } from "lucide-react";

export default function ResendVerificationPage() {
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        setMessage("");
        setError("");
        setLoading(true);

        try {
            const response = await fetch("/api/resend-verification", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ email }),
            });

            const result = await response.json();

            if (!response.ok) {
                setError(result.message || "Unable to process your request.");
                return;
            }

            setMessage(result.message);
            setEmail("");
        } catch {
            setError("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm">
                <div className="mb-5 flex justify-center">
                    <Mail className="h-12 w-12 text-blue-600" />
                </div>

                <h1 className="text-center text-2xl font-bold text-[#101D3A]">
                    Resend Verification Email
                </h1>

                <p className="mt-3 text-center text-sm text-gray-600">
                    Enter the email address you used during registration.
                    We will send you a new verification link if your account
                    still needs verification.
                </p>

                <form onSubmit={handleSubmit} className="mt-7 space-y-4">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Email Address
                        </label>

                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    {message && (
                        <div className="flex gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                            <CheckCircle2 className="h-5 w-5 shrink-0" />
                            <p>{message}</p>
                        </div>
                    )}

                    {error && (
                        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-lg bg-blue-600 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? "Sending..." : "Resend Verification Email"}
                    </button>
                </form>

                <div className="mt-6 text-center text-sm">
                    <Link href="/login" className="font-medium text-blue-600 hover:underline">
                        Back to Login
                    </Link>
                </div>
            </div>
        </main>
    );
}