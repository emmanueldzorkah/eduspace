"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

type VerificationState = "loading" | "success" | "error";

export default function VerifyEmailPage() {
    const [status, setStatus] = useState<VerificationState>("loading");
    const [message, setMessage] = useState("Verifying your email address...");

    useEffect(() => {
        async function verifyEmail() {
            const token = new URLSearchParams(window.location.search).get("token");

            if (!token) {
                setStatus("error");
                setMessage("The verification link is invalid or incomplete.");
                return;
            }

            try {
                const response = await fetch("/api/verify-email", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ token }),
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Email verification failed.");
                }

                setStatus("success");
                setMessage(result.message);
            } catch (error) {
                setStatus("error");
                setMessage(
                    error instanceof Error
                        ? error.message
                        : "Something went wrong. Please try again."
                );
            }
        }

        verifyEmail();
    }, []);

    return (
        <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
                <div className="mb-5 flex justify-center">
                    {status === "loading" && (
                        <Loader2 className="h-14 w-14 animate-spin text-blue-600" />
                    )}

                    {status === "success" && (
                        <CheckCircle2 className="h-14 w-14 text-green-600" />
                    )}

                    {status === "error" && (
                        <XCircle className="h-14 w-14 text-red-600" />
                    )}
                </div>

                <h1 className="text-2xl font-bold text-[#101D3A]">
                    {status === "loading"
                        ? "Verifying your email"
                        : status === "success"
                            ? "Email Verified"
                            : "Verification Failed"}
                </h1>

                <p className="mt-3 text-sm leading-6 text-gray-600">
                    {message}
                </p>

                {status !== "loading" && (
                    <Link
                        href="/login"
                        className="mt-7 inline-flex rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                        Continue to Login
                    </Link>
                )}
            </div>
        </main>
    );
}