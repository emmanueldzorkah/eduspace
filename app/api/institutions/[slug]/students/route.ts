
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteContext {
    params: Promise<{ slug: string }>;
}

const studentSchema = z.object({
    userId: z.string().min(1, "Please select a user."),
    programmeId: z.string().min(1, "Please select a programme."),
    studentNumber: z.string()
        .trim()
        .min(2, "Student number is required.")
        .max(50)
        .transform((value) => value.toUpperCase()),
    admissionDate: z.string().min(1, "Admission date is required.")
        .refine(
            (value) => !Number.isNaN(Date.parse(value)),
            "Invalid admission date."
        ),
    currentLevel: z.number().int().min(1).max(20).default(1),
    admissionApplicationId: z.string().min(1).optional(),
});

const studentStatuses = [
    "ACTIVE",
    "DEFERRED",
    "SUSPENDED",
    "WITHDRAWN",
    "GRADUATED",
] as const;

// GET: List institution students
export async function GET(
    request: NextRequest,
    { params }: RouteContext
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json(
                { error: "Unauthorized." },
                { status: 401 }
            );
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership) {
            return NextResponse.json(
                { error: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "This institution is not active." },
                { status: 403 }
            );
        }

        const searchParams = request.nextUrl.searchParams;

        const search = searchParams.get("search")?.trim() || "";
        const status = searchParams.get("status");
        const programmeId = searchParams.get("programmeId");

        if (
            status &&
            !studentStatuses.includes(status as typeof studentStatuses[number])
        ) {
            return NextResponse.json(
                { error: "Invalid student status." },
                { status: 400 }
            );
        }

        const students = await prisma.student.findMany({
            where: {
                institutionId: membership.institutionId,

                ...(status ? {
                    status: status as typeof studentStatuses[number],
                } : {}),

                ...(programmeId ? { programmeId } : {}),

                ...(search ? {
                    OR: [
                        {
                            studentNumber: {
                                contains: search,
                            },
                        },
                        {
                            user: {
                                firstName: {
                                    contains: search,
                                },
                            },
                        },
                        {
                            user: {
                                lastName: {
                                    contains: search,
                                },
                            },
                        },
                        {
                            user: {
                                email: {
                                    contains: search,
                                },
                            },
                        },
                    ],
                } : {}),
            },

            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        otherNames: true,
                        email: true,
                        phone: true,
                    },
                },
                programme: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        qualification: true,
                    },
                },
            },

            orderBy: {
                createdAt: "desc",
            },
        });

        return NextResponse.json({ students });
    } catch (error) {
        console.error("GET students error:", error);

        return NextResponse.json(
            { error: "Unable to retrieve students." },
            { status: 500 }
        );
    }
}

// POST: Register a student
export async function POST(
    request: NextRequest,
    { params }: RouteContext
) {
    try {
        const { slug } = await params;
        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json(
                { error: "Unauthorized." },
                { status: 401 }
            );
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership) {
            return NextResponse.json(
                { error: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "This institution is not active." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { error: "You do not have permission to view the student directory." },
                { status: 403 }
            );
        }

        if (membership.role !== "INSTITUTION_ADMIN") {
            return NextResponse.json(
                { error: "You do not have permission to register students." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validation = studentSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    error: "Invalid student details.",
                    details: validation.error.flatten(),
                },
                { status: 400 }
            );
        }

        const {
            userId,
            programmeId,
            studentNumber,
            admissionDate,
            currentLevel,
            admissionApplicationId,
        } = validation.data;

        // Confirm that the user exists and is active.
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                status: true,
                emailVerified: true,
            },
        });

        if (!user) {
            return NextResponse.json(
                { error: "Selected user was not found." },
                { status: 404 }
            );
        }

        if (user.status !== "ACTIVE" || !user.emailVerified) {
            return NextResponse.json(
                { error: "The selected user must have an active, verified account." },
                { status: 400 }
            );
        }

        // Confirm that the programme belongs to this institution.
        const programme = await prisma.programme.findFirst({
            where: {
                id: programmeId,
                institutionId: membership.institutionId,
                status: "ACTIVE",
            },
        });

        if (!programme) {
            return NextResponse.json(
                { error: "Selected programme was not found or is inactive." },
                { status: 404 }
            );
        }

        // Validate an optional admission application.
        if (admissionApplicationId) {
            const application = await prisma.admissionApplication.findFirst({
                where: {
                    id: admissionApplicationId,
                    institutionId: membership.institutionId,
                    status: "ACCEPTED",
                },
            });

            if (!application) {
                return NextResponse.json(
                    { error: "A valid accepted admission application was not found." },
                    { status: 404 }
                );
            }

            if (application.email.toLowerCase() !==
                (await prisma.user.findUnique({
                    where: { id: userId },
                    select: { email: true },
                }))?.email.toLowerCase()
            ) {
                return NextResponse.json(
                    { error: "The selected user does not match the admission application." },
                    { status: 400 }
                );
            }
        }

        // Check existing institution membership.
        const existingMembership = await prisma.membership.findFirst({
            where: {
                institutionId: membership.institutionId,
                userId,
            },
        });

        if (
            existingMembership &&
            existingMembership.role !== "STUDENT"
        ) {
            return NextResponse.json(
                { error: "This user already has a different role in the institution." },
                { status: 409 }
            );
        }

        if (
            existingMembership &&
            existingMembership.status !== "ACTIVE"
        ) {
            return NextResponse.json(
                { error: "This user's institution membership is not active." },
                { status: 409 }
            );
        }

        const student = await prisma.$transaction(async (tx) => {
            // Create a STUDENT membership if one does not already exist.
            if (!existingMembership) {
                await tx.membership.create({
                    data: {
                        institutionId: membership.institutionId,
                        userId,
                        role: "STUDENT",
                        status: "ACTIVE",
                    },
                });
            }

            return tx.student.create({
                data: {
                    institutionId: membership.institutionId,
                    userId,
                    programmeId,
                    studentNumber,
                    admissionDate: new Date(admissionDate),
                    currentLevel,
                    admissionApplicationId,
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            otherNames: true,
                            email: true,
                        },
                    },
                    programme: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                            qualification: true,
                        },
                    },
                },
            });
        });

        return NextResponse.json(
            {
                student,
                message: "Student registered successfully.",
            },
            { status: 201 }
        );
    } catch (error: unknown) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2002"
        ) {
            return NextResponse.json(
                {
                    error: "This student number or user is already registered in the institution.",
                },
                { status: 409 }
            );
        }

        console.error("POST student error:", error);

        return NextResponse.json(
            { error: "Unable to register student." },
            { status: 500 }
        );
    }
}
