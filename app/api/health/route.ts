
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
    try {
        await prisma.$queryRaw`SELECT 1`;

        return NextResponse.json({
            success: true,
            application: "EduSpace",
            database: "Connected",
            message: "EduSpace is running successfully.",
        });
    } catch (error) {
        console.error("Database connection failed:", error);

        return NextResponse.json(
            {
                success: false,
                application: "EduSpace",
                database: "Disconnected",
                message: "Unable to connect to the database.",
            },
            { status: 500 }
        );
    }
}
