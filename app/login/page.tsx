"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, LoaderCircle } from "lucide-react";

function getResponseMessage(result: unknown): string | null {
    if (
        typeof result === "object" &&
        result !== null &&
        "message" in result &&
        typeof result.message === "string"
    ) {
        return result.message;
    }

    return null;
}

export default function LoginPage() {
    const router = useRouter();
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setLoading(true);

        const formData = new FormData(event.currentTarget);

        try {
            const response = await fetch("/api/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: formData.get("email"),
                    password: formData.get("password"),
                }),
            });

            const result: unknown = await response.json();

            if (!response.ok) {
                setError(
                    getResponseMessage(result) ||
                    "Unable to sign in. Please check your details and try again."
                );
                return;
            }

            router.replace("/dashboard");
        } catch {
            setError("Unable to connect to EduSpace. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-sm sm:p-10">
                <div className="mb-8 text-center">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 text-2xl font-bold text-[#101D3A]"
                    >
                        <Building2 className="h-8 w-8 text-blue-600" />
                        EduSpace
                    </Link>

                    <h1 className="mt-6 text-2xl font-bold text-[#101D3A]">
                        Sign in to your account
                    </h1>
                    <p className="mt-2 text-sm text-gray-600">
                        Access your institution workspace.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {error && (
                        <p
                            role="alert"
                            className="rounded-lg bg-red-50 p-4 text-sm text-red-700"
                        >
                            {error}
                        </p>
                    )}

                    <div>
                        <label
                            htmlFor="email"
                            className="block text-sm font-semibold text-gray-700"
                        >
                            Email Address
                        </label>
                        <input
                            id="email"
                            name="email"
                            type="email"
                            required
                            autoComplete="username"
                            placeholder="you@example.com"
                            className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="password"
                            className="block text-sm font-semibold text-gray-700"
                        >
                            Password
                        </label>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            required
                            autoComplete="current-password"
                            className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? (
                            <>
                                <LoaderCircle
                                    className="h-5 w-5 animate-spin"
                                    aria-hidden="true"
                                />
                                Signing in...
                            </>
                        ) : (
                            "Sign In"
                        )}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-gray-600">
                    Need to verify your email?{" "}
                    <Link
                        href="/resend-verification"
                        className="font-semibold text-blue-600 hover:underline"
                    >
                        Resend verification email
                    </Link>
                </p>

                <p className="mt-3 text-center text-sm text-gray-600">
                    New to EduSpace?{" "}
                    <Link
                        href="/register"
                        className="font-semibold text-blue-600 hover:underline"
                    >
                        Register your institution
                    </Link>
                </p>
            </div>
        </main>
    );
}
