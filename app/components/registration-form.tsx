
"use client";

import { useState } from "react";
import Link from "next/link";
import {
    Building2,
    UserRound,
    ShieldCheck,
    ArrowRight,
    LoaderCircle,
} from "lucide-react";

const initialForm = {
    institutionName: "",
    institutionType: "",
    institutionEmail: "",
    institutionPhone: "",
    country: "Ghana",
    firstName: "",
    lastName: "",
    otherNames: "",
    adminEmail: "",
    adminPhone: "",
    password: "",
    confirmPassword: "",
};

export default function RegistrationForm() {
    const [form, setForm] = useState(initialForm);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    function updateField(
        event: React.ChangeEvent<
            HTMLInputElement | HTMLSelectElement
        >
    ) {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    }

    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        setError("");
        setMessage("");
        setLoading(true);

        try {
            const response = await fetch("/api/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(form),
            });

            const result = await response.json();

            if (!response.ok) {
                console.error("Registration validation errors:", result.errors);

                const validationErrors = result.errors?.fieldErrors;

                const errorMessages = validationErrors
                    ? Object.entries(validationErrors)
                        .flatMap(([field, messages]) =>
                            (messages as string[]).map(
                                (message) => `${field}: ${message}`
                            )
                        )
                    : [];

                setError(
                    errorMessages.length > 0
                        ? errorMessages.join(" | ")
                        : result.message || "Registration failed."
                );

                return;
              }

            setMessage(result.message);
            setForm(initialForm);
        } catch {
            setError(
                "Unable to connect to EduSpace. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }

    const inputClass =
        "mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

    const labelClass =
        "text-sm font-semibold text-gray-700";

    return (
        <div className="min-h-screen bg-gray-50 px-4 py-12">
            <div className="mx-auto max-w-3xl">

                <div className="mb-8 text-center">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 text-2xl font-bold text-[#101D3A]"
                    >
                        <Building2 className="h-8 w-8 text-blue-600" />
                        EduSpace
                    </Link>

                    <h1 className="mt-6 text-3xl font-bold text-[#101D3A]">
                        Register your institution
                    </h1>

                    <p className="mt-2 text-gray-600">
                        Get started with a smarter way to manage your
                        educational institution.
                    </p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-10"
                >

                    {error && (
                        <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    {message && (
                        <div className="mb-6 rounded-lg bg-green-50 p-4 text-sm text-green-700">
                            {message}
                        </div>
                    )}

                    {/* Institution Information */}
                    <section>
                        <div className="mb-6 flex items-center gap-3">
                            <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                                <Building2 size={22} />
                            </div>

                            <div>
                                <h2 className="font-bold text-[#101D3A]">
                                    Institution Information
                                </h2>
                                <p className="text-sm text-gray-500">
                                    Tell us about your institution.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">

                            <div className="sm:col-span-2">
                                <label className={labelClass}>
                                    Institution Name *
                                </label>
                                <input
                                    required
                                    name="institutionName"
                                    value={form.institutionName}
                                    onChange={updateField}
                                    placeholder="Enter institution name"
                                    className={inputClass}
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <label className={labelClass}>
                                    Institution Type *
                                </label>
                                <select
                                    required
                                    name="institutionType"
                                    value={form.institutionType}
                                    onChange={updateField}
                                    className={inputClass}
                                >
                                    <option value="">
                                        Select institution type
                                    </option>
                                    <option value="UNIVERSITY">
                                        University
                                    </option>
                                    <option value="TECHNICAL_UNIVERSITY">
                                        Technical University
                                    </option>
                                    <option value="UNIVERSITY_COLLEGE">
                                        University College
                                    </option>
                                    <option value="COLLEGE_OF_EDUCATION">
                                        College of Education
                                    </option>
                                    <option value="PROFESSIONAL_INSTITUTION">
                                        Professional Institution
                                    </option>
                                    <option value="OTHER">
                                        Other Educational Institution
                                    </option>
                                </select>
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Institution Email
                                </label>
                                <input
                                    type="email"
                                    name="institutionEmail"
                                    value={form.institutionEmail}
                                    onChange={updateField}
                                    placeholder="info@institution.edu"
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Institution Phone
                                </label>
                                <input
                                    name="institutionPhone"
                                    value={form.institutionPhone}
                                    onChange={updateField}
                                    placeholder="Institution contact number"
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Country *
                                </label>
                                <input
                                    required
                                    name="country"
                                    value={form.country}
                                    onChange={updateField}
                                    className={inputClass}
                                />
                            </div>

                        </div>
                    </section>

                    <div className="my-9 border-t border-gray-200" />

                    {/* Administrator Information */}
                    <section>
                        <div className="mb-6 flex items-center gap-3">
                            <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                                <UserRound size={22} />
                            </div>

                            <div>
                                <h2 className="font-bold text-[#101D3A]">
                                    Administrator Account
                                </h2>
                                <p className="text-sm text-gray-500">
                                    Create the primary administrator account.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">

                            <div>
                                <label className={labelClass}>
                                    First Name *
                                </label>
                                <input
                                    required
                                    name="firstName"
                                    value={form.firstName}
                                    onChange={updateField}
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Last Name *
                                </label>
                                <input
                                    required
                                    name="lastName"
                                    value={form.lastName}
                                    onChange={updateField}
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Other Names
                                </label>
                                <input
                                    name="otherNames"
                                    value={form.otherNames}
                                    onChange={updateField}
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Administrator Phone
                                </label>
                                <input
                                    name="adminPhone"
                                    value={form.adminPhone}
                                    onChange={updateField}
                                    className={inputClass}
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <label className={labelClass}>
                                    Administrator Email *
                                </label>
                                <input
                                    required
                                    type="email"
                                    name="adminEmail"
                                    value={form.adminEmail}
                                    onChange={updateField}
                                    placeholder="Enter your email address"
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Password *
                                </label>
                                <input
                                    required
                                    type="password"
                                    name="password"
                                    value={form.password}
                                    onChange={updateField}
                                    minLength={12}
                                    autoComplete="new-password"
                                    className={inputClass}
                                />
                                <p className="mt-1 text-xs text-gray-500">
                                    At least 12 characters, including uppercase,
                                    lowercase and a number.
                                </p>
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Confirm Password *
                                </label>
                                <input
                                    required
                                    type="password"
                                    name="confirmPassword"
                                    value={form.confirmPassword}
                                    onChange={updateField}
                                    minLength={12}
                                    autoComplete="new-password"
                                    className={inputClass}
                                />
                            </div>

                        </div>
                    </section>

                    <div className="mt-8 rounded-lg bg-blue-50 p-4">
                        <div className="flex items-start gap-3">
                            <ShieldCheck className="mt-0.5 shrink-0 text-blue-600" />
                            <p className="text-sm text-blue-900">
                                Your institution registration will be reviewed.
                                You will need to verify your email address before
                                accessing your account.
                            </p>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="mt-8 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-4 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? (
                            <>
                                <LoaderCircle className="animate-spin" size={20} />
                                Submitting...
                            </>
                        ) : (
                            <>
                                Register Institution
                                <ArrowRight size={20} />
                            </>
                        )}
                    </button>

                    <p className="mt-6 text-center text-sm text-gray-600">
                        Already have an account?{" "}
                        <Link
                            href="/login"
                            className="font-semibold text-blue-600 hover:underline"
                        >
                            Sign in
                        </Link>
                    </p>

                </form>
            </div>
        </div>
    );
}
