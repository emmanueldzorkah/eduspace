"use client";

import { useState } from "react";
import { Bell, Menu, UserCircle, ChevronDown } from "lucide-react";
import LogoutButton from "@/app/components/logout-button";

interface InstitutionHeaderProps {
    institutionName: string;
    firstName: string;
    lastName: string;
    role: string;
}

export default function InstitutionHeader({
    institutionName,
    firstName,
    lastName,
    role,
}: InstitutionHeaderProps) {
    const [showProfile, setShowProfile] = useState(false);

    return (
        <header className="flex h-20 items-center justify-between border-b bg-white px-6">
            <div>
                <p className="text-xs text-gray-500">
                    Institution Workspace
                </p>
                <h1 className="text-lg font-semibold text-[#101D3A]">
                    {institutionName}
                </h1>
            </div>

            <div className="flex items-center gap-5">
                <button
                    type="button"
                    aria-label="Notifications"
                    className="relative text-gray-500 hover:text-blue-600"
                >
                    <Bell className="h-5 w-5" />
                </button>

                <div className="relative">
                    <button
                        type="button"
                        onClick={() => setShowProfile(!showProfile)}
                        className="flex items-center gap-3"
                    >
                        <UserCircle className="h-9 w-9 text-gray-500" />

                        <div className="hidden text-left sm:block">
                            <p className="text-sm font-semibold text-gray-800">
                                {firstName} {lastName}
                            </p>
                            <p className="text-xs text-gray-500">
                                {role.replaceAll("_", " ")}
                            </p>
                        </div>

                        <ChevronDown className="h-4 w-4 text-gray-400" />
                    </button>

                    {showProfile && (
                        <div className="absolute right-0 top-12 z-50 w-64 rounded-xl border bg-white p-4 shadow-lg">
                            <p className="text-sm font-semibold text-gray-800">
                                {firstName} {lastName}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                                {institutionName}
                            </p>

                            <div className="mt-4 border-t pt-3">
                                <LogoutButton />
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}