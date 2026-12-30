
"use client";

import { useState } from "react";

interface InstitutionProfileFormProps {
    slug: string;
    institution: {
        name: string;
        email: string | null;
        phone: string | null;
        website: string | null;
        address: string | null;
    };
}

export default function InstitutionProfileForm({
    slug,
    institution,
}: InstitutionProfileFormProps) {
    const [form, setForm] = useState({
        name: institution.name,
        email: institution.email ?? "",
        phone: institution.phone ?? "",
        website: institution.website ?? "",
        address: institution.address ?? "",
    });

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [isError, setIsError] = useState(false);

    function handleChange(
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) {
        const { name, value } = event.target;

        setForm((current) => ({
            ...current,
            [name]: value,
        }));
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setLoading(true);
        setMessage("");
        setIsError(false);

        try {
            const response = await fetch(`/api/institution/${slug}/profile`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(form),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to save changes.");
            }

            setMessage(result.message || "Profile updated successfully.");
        } catch (error) {
            setIsError(true);
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Something went wrong. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }

    const inputClass =
        "mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="rounded-xl border bg-white p-6">
                <h3 className="text-lg font-semibold text-[#101D3A]">
                    Basic Information
                </h3>

                <div className="mt-6 grid gap-5 md:grid-cols-2">
                    <label className="text-sm font-medium text-gray-700">
                        Institution Name *
                        <input
                            name="name"
                            value={form.name}
                            onChange={handleChange}
                            required
                            minLength={2}
                            maxLength={200}
                            className={inputClass}
                        />
                    </label>

                    <label className="text-sm font-medium text-gray-700">
                        Official Email
                        <input
                            type="email"
                            name="email"
                            value={form.email}
                            onChange={handleChange}
                            className={inputClass}
                        />
                    </label>

                    <label className="text-sm font-medium text-gray-700">
                        Phone Number
                        <input
                            name="phone"
                            value={form.phone}
                            onChange={handleChange}
                            maxLength={30}
                            className={inputClass}
                        />
                    </label>

                    <label className="text-sm font-medium text-gray-700">
                        Website
                        <input
                            type="url"
                            name="website"
                            value={form.website}
                            onChange={handleChange}
                            placeholder="https://example.com"
                            className={inputClass}
                        />
                    </label>
                </div>

                <label className="mt-5 block text-sm font-medium text-gray-700">
                    Institution Address
                    <textarea
                        name="address"
                        value={form.address}
                        onChange={handleChange}
                        rows={3}
                        maxLength={500}
                        className={inputClass}
                    />
                </label>
            </div>

            {message && (
                <div
                    role="status"
                    className={`rounded-lg p-4 text-sm ${isError
                            ? "bg-red-50 text-red-700"
                            : "bg-green-50 text-green-700"
                        }`}
                >
                    {message}
                </div>
            )}

            <div className="flex justify-end">
                <button
                    type="submit"
                    disabled={loading}
                    className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {loading ? "Saving..." : "Save Changes"}
                </button>
            </div>
        </form>
    );
}
