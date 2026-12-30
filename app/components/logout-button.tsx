"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LogoutButton() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    async function handleLogout() {
        setLoading(true);

        try {
            const response = await fetch("/api/logout", {
                method: "POST",
            });

            if (!response.ok) {
                throw new Error("Logout failed.");
            }

            router.replace("/login");
            router.refresh();
        } catch {
            setLoading(false);
            alert("Unable to sign out. Please try again.");
        }
    }

    return (
        <button
            onClick={handleLogout}
            disabled={loading}
            className="rounded-lg bg-red-600 px-5 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
        >
            {loading ? "Signing out..." : "Sign Out"}
        </button>
    );
}