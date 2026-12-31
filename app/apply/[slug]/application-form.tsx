
"use client";
import { useEffect, useState } from "react";

interface AdmissionCycle {
    id: string;
    name: string;
    academicYear: {
        name: string;
    };
}

interface Programme {
    id: string;
    name: string;
    code: string;
    qualification: string;
    duration: string;
    studyMode: string;
}

interface AdmissionRequirement {
    id: string;
    name: string;
    description: string | null;
    type:
    | "TEXT"
    | "NUMBER"
    | "DATE"
    | "SELECT"
    | "MULTI_SELECT"
    | "CHECKBOX"
    | "FILE"
    | "MULTIPLE_FILES";
    isRequired: boolean;
    options: string[] | null;
}

interface Props {
    slug: string;
    cycles: AdmissionCycle[];
    programmes: Programme[];
}

export default function PublicAdmissionApplicationForm({
    slug,
    cycles,
    programmes,
}: Props) {
    const [form, setForm] = useState({
        admissionCycleId: "",
        programmeId: "",
        firstName: "",
        lastName: "",
        otherNames: "",
        email: "",
        phone: "",
        dateOfBirth: "",
        gender: "",
        nationality: "",
        address: "",
    });
    const [requirements, setRequirements] = useState<AdmissionRequirement[]>([]);
    const [requirementResponses, setRequirementResponses] = useState<
        Record<string, string | string[] | boolean | File | File[]>
    >({});
    const [loadingRequirements, setLoadingRequirements] = useState(false);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        if (!form.programmeId) {
            setRequirements([]);
            setRequirementResponses({});
        }

        let cancelled = false;

        async function loadRequirements() {
            setLoadingRequirements(true);
            setRequirements([]);
            setRequirementResponses({});

            try {
                const response = await fetch(
                    `/api/apply/${encodeURIComponent(slug)}?programmeId=${encodeURIComponent(form.programmeId)}`
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.error || "Unable to load programme requirements."
                    );
                }

                if (!cancelled) {
                    setRequirements(result.requirements || []);
                }
            } catch (error) {
                if (!cancelled) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load programme requirements."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoadingRequirements(false);
                }
            }
        }

        loadRequirements();

        return () => {
            cancelled = true;
        };
    }, [slug, form.programmeId]);

    function handleChange(
        event: React.ChangeEvent<
            HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >
    ) {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    }

    function handleRequirementChange(
        requirementId: string,
        value: string | string[] | boolean | File | File[]
    ) {
        setRequirementResponses((previous) => ({
            ...previous,
            [requirementId]: value,
        }));
    }


    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setSuccess("");
        setSubmitting(true);

        try {
            const formData = new FormData();

            // Required application fields
            formData.append("admissionCycleId", form.admissionCycleId);
            formData.append("programmeId", form.programmeId);
            formData.append("firstName", form.firstName);
            formData.append("lastName", form.lastName);
            formData.append("email", form.email);
            formData.append("phone", form.phone);

            // Optional application fields
            if (form.otherNames) formData.append("otherNames", form.otherNames);
            if (form.dateOfBirth) formData.append("dateOfBirth", form.dateOfBirth);
            if (form.gender) formData.append("gender", form.gender);
            if (form.nationality) formData.append("nationality", form.nationality);
            if (form.address) formData.append("address", form.address);

            // Identify requirements that accept uploaded files
            const fileRequirementIds = new Set(
                requirements
                    .filter(
                        (requirement) =>
                            requirement.type === "FILE" ||
                            requirement.type === "MULTIPLE_FILES"
                    )
                    .map((requirement) => requirement.id)
            );

            // Prepare requirement responses and attach uploaded files
            const responseMetadata = Object.entries(requirementResponses).map(
                ([requirementId, value]) => {
                    if (fileRequirementIds.has(requirementId)) {
                        const files = value instanceof File
                            ? [value]
                            : Array.isArray(value)
                                ? value.filter(
                                    (item): item is File => item instanceof File
                                )
                                : [];

                        files.forEach((file) => {
                            formData.append(`file_${requirementId}`, file);
                        });

                        return { requirementId };
                    }

                    return { requirementId, value };
                }
            );

            formData.append(
                "requirementResponses",
                JSON.stringify(responseMetadata)
            );

            const response = await fetch(
                `/api/apply/${encodeURIComponent(slug)}`,
                {
                    method: "POST",
                    body: formData,
                }
            );

            const result = await response.json();

            if (!response.ok) {
                setError(result.error || "Unable to submit your application.");
                return;
            }

            setSuccess(
                `Your application has been submitted successfully. Your application number is ${result.application.applicationNumber}. Please keep this number for future reference.`
            );

            setForm({
                admissionCycleId: "",
                programmeId: "",
                firstName: "",
                lastName: "",
                otherNames: "",
                email: "",
                phone: "",
                dateOfBirth: "",
                gender: "",
                nationality: "",
                address: "",
            });

            setRequirementResponses({});
            event.currentTarget.reset();

        } catch {
            setError("A network error occurred. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    if (cycles.length === 0) {
        return (
            <div className="rounded-xl border border-gray-200 bg-white p-6 text-gray-600">
                Applications are currently closed. Please check again later.
            </div>
        );
    }

    return (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm md:p-8">
            <div className="mb-6">
                <h3 className="text-xl font-bold text-[#101D3A]">
                    Application Form
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                    Complete the information below to apply for admission.
                    All fields marked with * are required.
                </p>
            </div>

            {error && (
                <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            {success && (
                <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                    {success}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-8">
                <section>
                    <h4 className="mb-4 border-b pb-2 font-semibold text-gray-900">
                        Programme Selection
                    </h4>

                    <div className="grid gap-5 md:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Admission Cycle *
                            </label>
                            <select
                                name="admissionCycleId"
                                value={form.admissionCycleId}
                                onChange={handleChange}
                                required
                                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                            >
                                <option value="">Select admission cycle</option>
                                {cycles.map((cycle) => (
                                    <option key={cycle.id} value={cycle.id}>
                                        {cycle.name} - {cycle.academicYear.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Programme *
                            </label>
                            <select
                                name="programmeId"
                                value={form.programmeId}
                                onChange={handleChange}
                                required
                                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                            >
                                <option value="">Select programme</option>
                                {programmes.map((programme) => (
                                    <option key={programme.id} value={programme.id}>
                                        {programme.name} ({programme.code})
                                    </option>
                                ))}
                            </select>
                            {loadingRequirements && (
                                <p className="text-sm text-gray-500">
                                    Loading programme requirements...
                                </p>
                            )}

                            {!loadingRequirements && requirements.length > 0 && (
                                <div className="space-y-5 rounded-xl border border-gray-200 p-5">
                                    <div>
                                        <h3 className="font-semibold text-gray-900">
                                            Additional Programme Requirements
                                        </h3>
                                        <p className="mt-1 text-sm text-gray-500">
                                            Please provide the information required for your selected programme.
                                        </p>
                                    </div>

                                    {requirements.map((requirement) => (
                                        <div key={requirement.id} className="space-y-2">
                                            <label className="block text-sm font-medium text-gray-700">
                                                {requirement.name}
                                                {requirement.isRequired && (
                                                    <span className="text-red-500"> *</span>
                                                )}
                                            </label>

                                            {requirement.description && (
                                                <p className="text-xs text-gray-500">
                                                    {requirement.description}
                                                </p>
                                            )}

                                            {requirement.type === "TEXT" && (
                                                <input
                                                    type="text"
                                                    required={requirement.isRequired}
                                                    value={
                                                        (requirementResponses[requirement.id] as string) || ""
                                                    }
                                                    onChange={(e) =>
                                                        handleRequirementChange(requirement.id, e.target.value)
                                                    }
                                                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                                />
                                            )}

                                            {requirement.type === "NUMBER" && (
                                                <input
                                                    type="number"
                                                    required={requirement.isRequired}
                                                    value={
                                                        (requirementResponses[requirement.id] as string) || ""
                                                    }
                                                    onChange={(e) =>
                                                        handleRequirementChange(requirement.id, e.target.value)
                                                    }
                                                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                                />
                                            )}

                                            {requirement.type === "DATE" && (
                                                <input
                                                    type="date"
                                                    required={requirement.isRequired}
                                                    value={
                                                        (requirementResponses[requirement.id] as string) || ""
                                                    }
                                                    onChange={(e) =>
                                                        handleRequirementChange(requirement.id, e.target.value)
                                                    }
                                                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                                />
                                            )}

                                            {requirement.type === "SELECT" && (
                                                <select
                                                    required={requirement.isRequired}
                                                    value={
                                                        (requirementResponses[requirement.id] as string) || ""
                                                    }
                                                    onChange={(e) =>
                                                        handleRequirementChange(requirement.id, e.target.value)
                                                    }
                                                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                                >
                                                    <option value="">Select an option</option>
                                                    {(requirement.options || []).map((option) => (
                                                        <option key={option} value={option}>
                                                            {option}
                                                        </option>
                                                    ))}
                                                </select>
                                            )}

                                            {requirement.type === "MULTI_SELECT" && (
                                                <div className="space-y-2">
                                                    {(requirement.options || []).map((option) => {
                                                        const selected =
                                                            (requirementResponses[requirement.id] as string[]) || [];

                                                        return (
                                                            <label
                                                                key={option}
                                                                className="flex items-center gap-2 text-sm text-gray-700"
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    checked={selected.includes(option)}
                                                                    onChange={(e) => {
                                                                        const updated = e.target.checked
                                                                            ? [...selected, option]
                                                                            : selected.filter(
                                                                                (item) => item !== option
                                                                            );

                                                                        handleRequirementChange(
                                                                            requirement.id,
                                                                            updated
                                                                        );
                                                                    }}
                                                                />
                                                                {option}
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            )}

                                            {requirement.type === "CHECKBOX" && (
                                                <label className="flex items-center gap-2 text-sm text-gray-700">
                                                    <input
                                                        type="checkbox"
                                                        required={requirement.isRequired}
                                                        checked={
                                                            (requirementResponses[requirement.id] as boolean) ||
                                                            false
                                                        }
                                                        onChange={(e) =>
                                                            handleRequirementChange(
                                                                requirement.id,
                                                                e.target.checked
                                                            )
                                                        }
                                                    />
                                                    Yes
                                                </label>
                                            )}

                                            {(requirement.type === "FILE" ||
                                                requirement.type === "MULTIPLE_FILES") && (
                                                <div className="text-sm text-amber-700">
                                                    {requirement.type === "FILE" && (
                                                        <input
                                                            type="file"
                                                            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                                                            required={requirement.isRequired}
                                                            onChange={(event) => {
                                                                const file = event.target.files?.[0];
                                                                handleRequirementChange(requirement.id, file || "");
                                                            }}
                                                            className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                                                        />
                                                    )}

                                                    {requirement.type === "MULTIPLE_FILES" && (
                                                        <input
                                                            type="file"
                                                            multiple
                                                            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                                                            required={requirement.isRequired}
                                                            onChange={(event) => {
                                                                const files = Array.from(event.target.files || []);
                                                                handleRequirementChange(requirement.id, files);
                                                            }}
                                                            className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                                                        />
                                                    )}

                                                    {(requirement.type === "FILE" ||
                                                        requirement.type === "MULTIPLE_FILES") && (
                                                            <p className="mt-1 text-xs text-gray-500">
                                                                Accepted formats: PDF, JPG and PNG. Maximum size: 5 MB per file.
                                                            </p>
                                                        )}
                                                    </div>
                                                )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                <section>
                    <h4 className="mb-4 border-b pb-2 font-semibold text-gray-900">
                        Personal Information
                    </h4>

                    <div className="grid gap-5 md:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                First Name *
                            </label>
                            <input
                                name="firstName"
                                value={form.firstName}
                                onChange={handleChange}
                                required
                                minLength={2}
                                maxLength={100}
                                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Last Name *
                            </label>
                            <input
                                name="lastName"
                                value={form.lastName}
                                onChange={handleChange}
                                required
                                minLength={2}
                                maxLength={100}
                                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Other Names
                            </label>
                            <input
                                name="otherNames"
                                value={form.otherNames}
                                onChange={handleChange}
                                maxLength={100}
                                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Date of Birth
                            </label>
                            <input
                                type="date"
                                name="dateOfBirth"
                                value={form.dateOfBirth}
                                onChange={handleChange}
                                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Gender
                            </label>
                            <select
                                name="gender"
                                value={form.gender}
                                onChange={handleChange}
                                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                            >
                                <option value="">Select gender</option>
                                <option value="MALE">Male</option>
                                <option value="FEMALE">Female</option>
                                <option value="OTHER">Other</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Nationality
                            </label>
                            <input
                                name="nationality"
                                value={form.nationality}
                                onChange={handleChange}
                                maxLength={100}
                                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                            />
                        </div>
                    </div>
                </section>

                <section>
                    <h4 className="mb-4 border-b pb-2 font-semibold text-gray-900">
                        Contact Information
                    </h4>

                    <div className="grid gap-5 md:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Email Address *
                            </label>
                            <input
                                type="email"
                                name="email"
                                value={form.email}
                                onChange={handleChange}
                                required
                                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Phone Number *
                            </label>
                            <input
                                type="tel"
                                name="phone"
                                value={form.phone}
                                onChange={handleChange}
                                required
                                minLength={7}
                                maxLength={30}
                                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Residential Address
                            </label>
                            <textarea
                                name="address"
                                value={form.address}
                                onChange={handleChange}
                                rows={3}
                                maxLength={1000}
                                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                            />
                        </div>
                    </div>
                </section>

                <div className="border-t pt-6">
                    <button
                        type="submit"
                        disabled={submitting || programmes.length === 0}
                        className="w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 md:w-auto"
                    >
                        {submitting ? "Submitting Application..." : "Submit Application"}
                    </button>
                </div>
            </form>
        </div>
    );
}
