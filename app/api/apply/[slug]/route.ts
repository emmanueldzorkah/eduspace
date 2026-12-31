
import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { saveAdmissionFile, deleteAdmissionFile,} from "@/lib/admission-upload";

const applicationSchema = z.object({
    admissionCycleId: z.string().min(1),
    programmeId: z.string().min(1),
    firstName: z.string().trim().min(2).max(100),
    lastName: z.string().trim().min(2).max(100),
    otherNames: z.string().trim().max(100).optional(),
    email: z.email(),
    phone: z.string().trim().min(7).max(30),
    dateOfBirth: z.coerce.date().optional(),
    gender: z.string().trim().max(30).optional(),
    nationality: z.string().trim().max(100).optional(),
    address: z.string().trim().max(1000).optional(),

    requirementResponses: z.array(
        z.object({
            requirementId: z.string().min(1),
            value: z.union([
                z.string(),
                z.array(z.string()),
                z.boolean(),
            ]).optional(),
        })
    ).optional().default([]),
});

interface RouteParams {
    params: Promise<{ slug: string }>;
}

export async function GET(request: Request, { params }: RouteParams) {
    try {
        const { slug } = await params;
        const now = new Date();

        const institution = await prisma.institution.findFirst({
            where: {
                slug,
                status: "ACTIVE",
            },
            select: {
                id: true,
                name: true,
                logoUrl: true,
                email: true,
                phone: true,
                website: true,
            },
        });

        if (!institution) {
            return NextResponse.json(
                { error: "Institution not found or unavailable." },
                { status: 404 }
            );
        }

        const cycles = await prisma.admissionCycle.findMany({
            where: {
                institutionId: institution.id,
                status: "OPEN",
                startDate: { lte: now },
                endDate: { gte: now },
            },
            select: {
                id: true,
                name: true,
                description: true,
                startDate: true,
                endDate: true,
                academicYear: {
                    select: {
                        name: true,
                    },
                },
            },
            orderBy: {
                startDate: "asc",
            },
        });

        const programmes = await prisma.programme.findMany({
            where: {
                institutionId: institution.id,
                status: "ACTIVE",
            },
            select: {
                id: true,
                name: true,
                code: true,
                qualification: true,
                duration: true,
                studyMode: true,
            },
            orderBy: {
                name: "asc",
            },
        });

        const { searchParams } = new URL(request.url);
        const programmeId = searchParams.get("programmeId");

        let requirements: {
            id: string;
            name: string;
            description: string | null;
            type: string;
            isRequired: boolean;
            options: unknown;
        }[] = [];

        if (programmeId) {
            const programme = await prisma.programme.findFirst({
                where: {
                    id: programmeId,
                    institutionId: institution.id,
                    status: "ACTIVE",
                },
                select: {
                    id: true,
                },
            });

            if (!programme) {
                return NextResponse.json(
                    { error: "Selected programme is unavailable." },
                    { status: 404 }
                );
            }

            requirements =
                await prisma.programmeAdmissionRequirement.findMany({
                    where: {
                        institutionId: institution.id,
                        programmeId: programme.id,
                        isActive: true,
                    },
                    select: {
                        id: true,
                        name: true,
                        description: true,
                        type: true,
                        isRequired: true,
                        options: true,
                    },
                    orderBy: {
                        sortOrder: "asc",
                    },
                });
        }

        return NextResponse.json({
            institution,
            cycles,
            programmes,
            requirements,
        });
    } catch (error) {
        console.error("Public application information error:", error);

        return NextResponse.json(
            { error: "Unable to retrieve application information." },
            { status: 500 }
        );
    }
}

export async function POST(request: Request, { params }: RouteParams) {
    try {
        const { slug } = await params;

        const formData = await request.formData();

        let requirementResponses;

        try {
            requirementResponses = JSON.parse(
                String(formData.get("requirementResponses") || "[]")
            );
        } catch {
            return NextResponse.json(
                { error: "Invalid programme requirement responses." },
                { status: 400 }
            );
        }

        const body = {
            admissionCycleId: formData.get("admissionCycleId"),
            programmeId: formData.get("programmeId"),
            firstName: formData.get("firstName"),
            lastName: formData.get("lastName"),
            otherNames: formData.get("otherNames") || undefined,
            email: formData.get("email"),
            phone: formData.get("phone"),
            dateOfBirth: formData.get("dateOfBirth") || undefined,
            gender: formData.get("gender") || undefined,
            nationality: formData.get("nationality") || undefined,
            address: formData.get("address") || undefined,
            requirementResponses,
        };

        const validation = applicationSchema.safeParse(body);
        if (!validation.success) {
            return NextResponse.json(
                {
                    error: "Please check the application information.",
                    details: z.flattenError(validation.error),
                },
                { status: 400 }
            );
        }

        const data = validation.data;

        const institution = await prisma.institution.findFirst({
            where: {
                slug,
                status: "ACTIVE",
            },
            select: {
                id: true,
            },
        });

        if (!institution) {
            return NextResponse.json(
                { error: "Institution not found or unavailable." },
                { status: 404 }
            );
        }

        const now = new Date();

        const cycle = await prisma.admissionCycle.findFirst({
            where: {
                id: data.admissionCycleId,
                institutionId: institution.id,
                status: "OPEN",
                startDate: { lte: now },
                endDate: { gte: now },
            },
        });

        if (!cycle) {
            return NextResponse.json(
                {
                    error: "This admission cycle is not currently accepting applications.",
                },
                { status: 400 }
            );
        }

        const programme = await prisma.programme.findFirst({
            where: {
                id: data.programmeId,
                institutionId: institution.id,
                status: "ACTIVE",
            },
        });

        if (!programme) {
            return NextResponse.json(
                { error: "Selected programme is unavailable." },
                { status: 400 }
            );
        }

        // Retrieve the actual active requirements for this programme.
        const requirements =
            await prisma.programmeAdmissionRequirement.findMany({
                where: {
                    institutionId: institution.id,
                    programmeId: programme.id,
                    isActive: true,
                },
                orderBy: {
                    sortOrder: "asc",
                },
            });

        const submittedResponses = data.requirementResponses;

        // Prevent duplicate requirement submissions.
        const submittedIds = submittedResponses.map(
            (response) => response.requirementId
        );

        if (new Set(submittedIds).size !== submittedIds.length) {
            return NextResponse.json(
                { error: "Duplicate programme requirement responses were submitted." },
                { status: 400 }
            );
        }

        const requirementMap = new Map(
            requirements.map((requirement) => [
                requirement.id,
                requirement,
            ])
        );

        // Reject responses belonging to another programme or institution.
        for (const response of submittedResponses) {
            if (!requirementMap.has(response.requirementId)) {
                return NextResponse.json(
                    {
                        error: "One or more submitted programme requirements are invalid.",
                    },
                    { status: 400 }
                );
            }
        }

        const responseMap = new Map(
            submittedResponses.map((response) => [
                response.requirementId,
                response.value,
            ])
        );

        const applicationNumber = `APP-${new Date().getFullYear()}-${randomUUID()
            .slice(0, 8)
            .toUpperCase()}`;


        const uploadedFiles: {
            storagePath: string;
            originalName: string;
            mimeType: string;
            size: number;
        }[] = [];

        const savedResponses: {
            institutionId: string;
            requirementId: string;
            requirementName: string;
            requirementType:
            | "TEXT"
            | "NUMBER"
            | "DATE"
            | "SELECT"
            | "MULTI_SELECT"
            | "CHECKBOX"
            | "FILE"
            | "MULTIPLE_FILES";
            value: string | null;
        }[] = [];

        const pendingFileRequirements: {
            requirementId: string;
            files: File[];
        }[] = [];

        for (const requirement of requirements) {
            const submittedValue = responseMap.get(requirement.id);

            const isFileRequirement =
                requirement.type === "FILE" ||
                requirement.type === "MULTIPLE_FILES";

            const submittedFiles = isFileRequirement
                ? formData
                    .getAll(`file_${requirement.id}`)
                    .filter((entry): entry is File => entry instanceof File)
                : [];

            const isEmpty = isFileRequirement
                ? submittedFiles.length === 0
                : submittedValue === undefined ||
                submittedValue === "" ||
                (Array.isArray(submittedValue) &&
                    submittedValue.length === 0);

            if (requirement.isRequired && isEmpty) {
                return NextResponse.json(
                    {
                        error: `The requirement "${requirement.name}" is compulsory.`,
                    },
                    { status: 400 }
                );
            }

            if (isEmpty) {
                continue;
            }

            let storedValue: string;

            switch (requirement.type) {
                case "TEXT": {
                    if (
                        typeof submittedValue !== "string" ||
                        submittedValue.trim() === ""
                    ) {
                        return NextResponse.json(
                            {
                                error: `Invalid response for "${requirement.name}".`,
                            },
                            { status: 400 }
                        );
                    }

                    storedValue = submittedValue.trim();
                    break;
                }

                case "NUMBER": {
                    if (
                        typeof submittedValue !== "string" ||
                        submittedValue.trim() === "" ||
                        !Number.isFinite(Number(submittedValue))
                    ) {
                        return NextResponse.json(
                            {
                                error: `Please provide a valid number for "${requirement.name}".`,
                            },
                            { status: 400 }
                        );
                    }

                    storedValue = submittedValue;
                    break;
                }

                case "DATE": {
                    if (
                        typeof submittedValue !== "string" ||
                        !/^\d{4}-\d{2}-\d{2}$/.test(submittedValue) ||
                        !Number.isFinite(Date.parse(submittedValue))
                    ) {
                        return NextResponse.json(
                            {
                                error: `Please provide a valid date for "${requirement.name}".`,
                            },
                            { status: 400 }
                        );
                    }

                    storedValue = submittedValue;
                    break;
                }

                case "SELECT": {
                    const options = Array.isArray(requirement.options)
                        ? requirement.options.filter(
                            (option): option is string =>
                                typeof option === "string"
                        )
                        : [];

                    if (
                        typeof submittedValue !== "string" ||
                        !options.includes(submittedValue)
                    ) {
                        return NextResponse.json(
                            {
                                error: `Invalid selection for "${requirement.name}".`,
                            },
                            { status: 400 }
                        );
                    }

                    storedValue = submittedValue;
                    break;
                }

                case "MULTI_SELECT": {
                    const options = Array.isArray(requirement.options)
                        ? requirement.options.filter(
                            (option): option is string =>
                                typeof option === "string"
                        )
                        : [];

                    if (
                        !Array.isArray(submittedValue) ||
                        submittedValue.some(
                            (option) => !options.includes(option)
                        ) ||
                        new Set(submittedValue).size !== submittedValue.length
                    ) {
                        return NextResponse.json(
                            {
                                error: `Invalid selections for "${requirement.name}".`,
                            },
                            { status: 400 }
                        );
                    }

                    storedValue = JSON.stringify(submittedValue);
                    break;
                }

                case "CHECKBOX": {
                    if (typeof submittedValue !== "boolean") {
                        return NextResponse.json(
                            {
                                error: `Invalid checkbox response for "${requirement.name}".`,
                            },
                            { status: 400 }
                        );
                    }

                    if (requirement.isRequired && !submittedValue) {
                        return NextResponse.json(
                            {
                                error: `You must confirm "${requirement.name}".`,
                            },
                            { status: 400 }
                        );
                    }

                    storedValue = String(submittedValue);
                    break;
                }

                case "FILE":
                case "MULTIPLE_FILES": {
                    if (
                        requirement.type === "FILE" &&
                        submittedFiles.length !== 1
                    ) {
                        return NextResponse.json(
                            {
                                error: `Please upload exactly one file for "${requirement.name}".`,
                            },
                            { status: 400 }
                        );
                    }

                    if (submittedFiles.length > 5) {
                        return NextResponse.json(
                            {
                                error: `You can upload a maximum of 5 files for "${requirement.name}".`,
                            },
                            { status: 400 }
                        );
                    }

                    pendingFileRequirements.push({
                        requirementId: requirement.id,
                        files: submittedFiles,
                    });

                    storedValue = "";
                    break;
                }
            }

            savedResponses.push({
                institutionId: institution.id,
                requirementId: requirement.id,
                requirementName: requirement.name,
                requirementType: requirement.type,
                value: storedValue,
            });
        }

    
        // Save uploaded documents after all requirements have been validated.
        try {
            for (const pending of pendingFileRequirements) {
                const requirementFiles: typeof uploadedFiles = [];

                for (const file of pending.files) {
                    const savedFile = await saveAdmissionFile(
                        file,
                        institution.id,
                        applicationNumber
                    );

                    uploadedFiles.push(savedFile);
                    requirementFiles.push(savedFile);
                }

                const savedResponse = savedResponses.find(
                    (response) => response.requirementId === pending.requirementId
                );

                if (savedResponse) {
                    savedResponse.value = JSON.stringify(
                        requirementFiles.length === 1 &&
                            requirementMap.get(pending.requirementId)?.type === "FILE"
                            ? requirementFiles[0]
                            : requirementFiles
                    );
                }
            }
        } catch (error) {
            await Promise.all(
                uploadedFiles.map((file) =>
                    deleteAdmissionFile(file.storagePath).catch(
                        (cleanupError) =>
                            console.error("File cleanup error:", cleanupError)
                    )
                )
            );

            uploadedFiles.length = 0;

            return NextResponse.json(
                {
                    error: error instanceof Error
                        ? error.message
                        : "Unable to save uploaded documents.",
                },
                { status: 400 }
            );
        }

        // Save the application and its responses together.
        const application = await prisma.$transaction(async (transaction) => {
            const createdApplication =
                await transaction.admissionApplication.create({
                    data: {
                        institutionId: institution.id,
                        admissionCycleId: cycle.id,
                        programmeId: programme.id,
                        applicationNumber,
                        firstName: data.firstName,
                        lastName: data.lastName,
                        otherNames: data.otherNames || null,
                        email: data.email.trim().toLowerCase(),
                        phone: data.phone,
                        dateOfBirth: data.dateOfBirth || null,
                        gender: data.gender || null,
                        nationality: data.nationality || null,
                        address: data.address || null,
                        status: "SUBMITTED",
                    },
                    select: {
                        id: true,
                        applicationNumber: true,
                        status: true,
                        createdAt: true,
                    },
                });

            if (savedResponses.length > 0) {
                await transaction.applicationRequirementResponse.createMany({
                    data: savedResponses.map((response) => ({
                        institutionId: response.institutionId,
                        applicationId: createdApplication.id,
                        requirementId: response.requirementId,
                        requirementName: response.requirementName,
                        requirementType: response.requirementType,
                        value: response.value,
                    })),
                });
            }
            return createdApplication;
        }).catch(async (error) => {
            await Promise.all(
                uploadedFiles.map((file) =>
                    deleteAdmissionFile(file.storagePath).catch(
                        (cleanupError) =>
                            console.error(
                                "File cleanup error:",
                                cleanupError
                            )
                    )
                )
            );

            uploadedFiles.length = 0;

            throw error;
        });

        return NextResponse.json(
            {
                message: "Application submitted successfully.",
                application,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Submit admission application error:", error);

        return NextResponse.json(
            {
                error: "Unable to submit your application. Please try again.",
            },
            { status: 500 }
        );
    }
}
