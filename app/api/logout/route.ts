import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";

export async function POST() {
    try {
        const cookieStore = await cookies();
        const sessionToken = cookieStore.get("eduspace_session")?.value;

        if (sessionToken) {
            const tokenHash = createHash("sha256")
                .update(sessionToken)
                .digest("hex");

            await prisma.session.updateMany({
                where: {
                    tokenHash,
                    revokedAt: null,
                },
                data: {
                    revokedAt: new Date(),
                },
            });
        }

        const response = NextResponse.json({
            success: true,
            message: "You have been logged out successfully.",
        });

        response.cookies.set("eduspace_session", "", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            expires: new Date(0),
        });

        return response;
    } catch (error) {
        console.error("Logout error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Unable to complete logout.",
            },
            { status: 500 }
        );
    }
}
