
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { institutionSchema } from "@/lib/validations/institution";

export async function POST(request: Request) {
    try {
        const body = await request.json();

        // Validate submitted information
        const result = institutionSchema.safeParse(body);

        if (!result.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Please check the submitted information.",
                    errors: result.error.flatten(),
                },
                { status: 400 }
            );
        }

        const data = result.data;

        // Standardise institution code
        const code = data.code.toUpperCase();

        // Check whether institution code already exists
        const existingInstitution = await prisma.institution.findUnique({
            where: { code },
        });

        if (existingInstitution) {
            return NextResponse.json(
                {
                    success: false,
                    message: "This institution code is already registered.",
                },
                { status: 409 }
            );
        }

        // Generate institution slug
        const baseSlug = data.name
            .toLowerCase()
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");

        let slug = baseSlug;
        let counter = 2;

        while (
            await prisma.institution.findUnique({
                where: { slug },
            })
        ) {
            slug = `${baseSlug}-${counter}`;
            counter++;
        }

        // Create institution
        const institution = await prisma.institution.create({
            data: {
                name: data.name,
                code,
                slug,
                type: data.type,
                email: data.email || null,
                phone: data.phone || null,
                website: data.website || null,
                address: data.address || null,
                country: data.country,
                status: "PENDING",
            },
            select: {
                id: true,
                name: true,
                code: true,
                slug: true,
                type: true,
                status: true,
                createdAt: true,
            },
        });

        return NextResponse.json(
            {
                success: true,
                message: "Institution registration submitted successfully.",
                data: institution,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Institution registration error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Unable to register institution. Please try again.",
            },
            { status: 500 }
        );
    }
}
