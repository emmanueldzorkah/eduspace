"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";

const navigationLinks = [
    { href: "#features", label: "Features" },
    { href: "#solutions", label: "Solutions" },
    { href: "#benefits", label: "Why EduSpace" },
    { href: "#pricing", label: "Pricing" },
    { href: "#about", label: "About" },
];

export default function MobileNavigation() {
    const [isOpen, setIsOpen] = useState(false);

    function closeMenu() {
        setIsOpen(false);
    }

    return (
        <div className="relative lg:hidden">
            <button
                type="button"
                aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={isOpen}
                aria-controls="mobile-navigation"
                className="rounded-lg border p-2 text-slate-700"
                onClick={() => setIsOpen((open) => !open)}
            >
                {isOpen ? <X size={23} /> : <Menu size={23} />}
            </button>

            <nav
                id="mobile-navigation"
                aria-label="Mobile navigation"
                hidden={!isOpen}
                className="absolute right-0 top-full z-50 mt-3 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-lg"
            >
                <div className="flex flex-col text-sm font-medium text-slate-700">
                    {navigationLinks.map((link) => (
                        <a
                            key={link.href}
                            href={link.href}
                            className="rounded-lg px-3 py-3 hover:bg-slate-50 hover:text-blue-600"
                            onClick={closeMenu}
                        >
                            {link.label}
                        </a>
                    ))}
                    <div className="mt-2 flex flex-col gap-2 border-t border-slate-200 pt-3">
                        <Link
                            href="/login"
                            className="rounded-lg px-3 py-3 hover:bg-slate-50 hover:text-blue-600"
                            onClick={closeMenu}
                        >
                            Sign In
                        </Link>
                        <Link
                            href="/register"
                            className="rounded-lg bg-blue-600 px-3 py-3 font-semibold text-white hover:bg-blue-700"
                            onClick={closeMenu}
                        >
                            Get Started
                            <ArrowRight className="ml-2 inline" size={16} />
                        </Link>
                    </div>
                </div>
            </nav>
        </div>
    );
}
