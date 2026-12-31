
import { randomUUID } from "crypto";
import path from "path";
import { mkdir, unlink, writeFile } from "fs/promises";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_TYPES = {
    "application/pdf": {
        extension: ".pdf",
        signature: (buffer: Buffer) =>
            buffer.subarray(0, 5).toString() === "%PDF-",
    },
    "image/jpeg": {
        extension: ".jpg",
        signature: (buffer: Buffer) =>
            buffer[0] === 0xff &&
            buffer[1] === 0xd8 &&
            buffer[2] === 0xff,
    },
    "image/png": {
        extension: ".png",
        signature: (buffer: Buffer) =>
            buffer.subarray(0, 8).equals(
                Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
            ),
    },
};

export async function saveAdmissionFile(
    file: File,
    institutionId: string,
    applicationNumber: string
) {
    if (!file || file.size === 0) {
        throw new Error("Please select a valid file.");
    }

    if (file.size > MAX_FILE_SIZE) {
        throw new Error("Each uploaded document must not exceed 5 MB.");
    }

    const fileType =
        ALLOWED_TYPES[file.type as keyof typeof ALLOWED_TYPES];

    if (!fileType) {
        throw new Error("Only PDF, JPG and PNG files are allowed.");
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    if (!fileType.signature(buffer)) {
        throw new Error("The uploaded file does not match its declared file type.");
    }

    const safeInstitutionId = institutionId.replace(/[^a-zA-Z0-9_-]/g, "");
    const safeApplicationNumber = applicationNumber.replace(
        /[^a-zA-Z0-9_-]/g,
        ""
    );

    if (!safeInstitutionId || !safeApplicationNumber) {
        throw new Error("Invalid document storage reference.");
    }

    const filename = `${randomUUID()}${fileType.extension}`;

    const relativePath = path.join(
        safeInstitutionId,
        "admissions",
        safeApplicationNumber,
        filename
    );

    const absolutePath = path.resolve(
        process.cwd(),
        "private-uploads",
        relativePath
    );

    const uploadRoot = path.resolve(process.cwd(), "private-uploads");

    if (!absolutePath.startsWith(uploadRoot + path.sep)) {
        throw new Error("Invalid document storage path.");
    }

    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, buffer, { flag: "wx" });

    return {
        originalName: path.basename(file.name).slice(0, 255),
        storagePath: relativePath,
        mimeType: file.type,
        size: file.size,
    };
}

export async function deleteAdmissionFile(storagePath: string) {
    const uploadRoot = path.resolve(process.cwd(), "private-uploads");
    const absolutePath = path.resolve(uploadRoot, storagePath);

    if (!absolutePath.startsWith(uploadRoot + path.sep)) {
        throw new Error("Invalid document storage path.");
    }

    try {
        await unlink(absolutePath);
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "ENOENT"
        ) {
            return;
        }

        throw error;
    }
}