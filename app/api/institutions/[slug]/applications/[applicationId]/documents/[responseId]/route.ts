import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readFile } from "fs/promises";
import path from "path";

interface RouteParams {
    params: Promise<{
        slug: string;
        applicationId: string;
        responseId: string;
    }>;
}

interface StoredFile {
    originalName: string;
    storagePath: string;
    mimeType: string;
    size: number;
}

const allowedMimeTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png",
];

export async function GET(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        const { slug, applicationId, responseId } = await params;

        const session = await getCurrentUser();

        if (!session) {
            return NextResponse.json(
                { message: "Unauthorized." },
                { status: 401 }
            );
        }

        const membership = session.user.memberships.find(
            (item) => item.institution.slug === slug
        );

        if (!membership) {
            return NextResponse.json(
                { message: "Institution access denied." },
                { status: 403 }
            );
        }

        if (membership.institution.status !== "ACTIVE") {
            return NextResponse.json(
                { message: "This institution is not active." },
                { status: 403 }
            );
        }

        const allowedRoles = [
            "INSTITUTION_ADMIN",
            "REGISTRAR",
            "ADMISSIONS_OFFICER",
        ];

        if (!allowedRoles.includes(membership.role)) {
            return NextResponse.json(
                { message: "You do not have permission to view documents." },
                { status: 403 }
            );
        }

        const response = await prisma.applicationRequirementResponse.findFirst({
            where: {
                id: responseId,
                institutionId: membership.institutionId,
                applicationId,
                application: {
                    institutionId: membership.institutionId,
                },
            },
            select: {
                id: true,
                requirementType: true,
                value: true,
            },
        });

        if (!response) {
            return NextResponse.json(
                { message: "Document record not found." },
                { status: 404 }
            );
        }

        if (
            response.requirementType !== "FILE" &&
            response.requirementType !== "MULTIPLE_FILES"
        ) {
            return NextResponse.json(
                { message: "This requirement does not contain uploaded files." },
                { status: 400 }
            );
        }

        if (!response.value) {
            return NextResponse.json(
                { message: "No uploaded document was found." },
                { status: 404 }
            );
        }

        let storedFiles: StoredFile[];

        try {
            const parsed = JSON.parse(response.value);
            storedFiles = Array.isArray(parsed) ? parsed : [parsed];
        } catch {
            return NextResponse.json(
                { message: "Invalid document metadata." },
                { status: 500 }
            );
        }

        const fileIndex = Number(
            request.nextUrl.searchParams.get("file") || "0"
        );

        if (
            !Number.isInteger(fileIndex) ||
            fileIndex < 0 ||
            fileIndex >= storedFiles.length
        ) {
            return NextResponse.json(
                { message: "Invalid document selection." },
                { status: 400 }
            );
        }

        const file = storedFiles[fileIndex];

        if (
            !file ||
            typeof file.storagePath !== "string" ||
            typeof file.originalName !== "string" ||
            !allowedMimeTypes.includes(file.mimeType)
        ) {
            return NextResponse.json(
                { message: "Invalid document information." },
                { status: 400 }
            );
        }

        const uploadRoot = path.resolve(
            process.cwd(),
            "private-uploads"
        );

        const absolutePath = path.resolve(
            uploadRoot,
            file.storagePath
        );

        if (
            absolutePath === uploadRoot ||
            !absolutePath.startsWith(uploadRoot + path.sep)
        ) {
            return NextResponse.json(
                { message: "Invalid document storage path." },
                { status: 400 }
            );
        }

        const institutionDirectory = path.resolve(
            uploadRoot,
            membership.institutionId
        );

        if (!absolutePath.startsWith(institutionDirectory + path.sep)) {
            return NextResponse.json(
                { message: "Invalid institution document path." },
                { status: 403 }
            );
        }

        const applicationNumber = await prisma.admissionApplication.findFirst({
            where: {
                id: applicationId,
                institutionId: membership.institutionId,
            },
            select: {
                applicationNumber: true,
            },
        });

        if (!applicationNumber) {
            return NextResponse.json(
                { message: "Application not found." },
                { status: 404 }
            );
        }

        const expectedDirectory = path.resolve(
            uploadRoot,
            membership.institutionId,
            "admissions",
            applicationNumber.applicationNumber
        );

        if (!absolutePath.startsWith(expectedDirectory + path.sep)) {
            return NextResponse.json(
                { message: "Invalid application document path." },
                { status: 403 }
            );
        }

        const fileBuffer = await readFile(absolutePath);

        const safeFilename = path
            .basename(file.originalName)
            .replace(/[^a-zA-Z0-9._-]/g, "_")
            .slice(0, 150);

        return new NextResponse(new Uint8Array(fileBuffer), {
            status: 200,
            headers: {
                "Content-Type": file.mimeType,
                "Content-Disposition": `inline; filename="${safeFilename}"`,
                "Content-Length": String(fileBuffer.length),
                "Cache-Control": "private, no-store, max-age=0",
                "X-Content-Type-Options": "nosniff",
                "Content-Security-Policy": "default-src 'none'; sandbox",
                "Referrer-Policy": "no-referrer",
            },
        });
    } catch (error) {
        console.error("View admission document error:", error);

        return NextResponse.json(
            { message: "Unable to retrieve the document." },
            { status: 500 }
        );
    }
}