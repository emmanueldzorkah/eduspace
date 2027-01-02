
"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    Users,
    BookOpen,
    UserPlus,
    Wallet,
    Library,
    ChartColumn,
    Settings,
    GraduationCap,
    Building2,
    Building,
    CalendarDays,
    CalendarRange,
    BookOpenCheck,
    FileText,
    ChevronDown,
    ChevronRight,
    ClipboardList,
} from "lucide-react";

interface InstitutionSidebarProps {
    slug: string;
}

interface NavigationItem {
    name: string;
    href: string;
    icon: React.ElementType;
}

interface NavigationGroup {
    name: string;
    icon: React.ElementType;
    children: NavigationItem[];
}

function InstitutionNavigation({ slug }: InstitutionSidebarProps) {
    const pathname = usePathname();

    const navigationGroups: NavigationGroup[] = [
        {
            name: "People Management",
            icon: Users,
            children: [
                {
                    name: "People",
                    href: `/institution/${slug}/people`,
                    icon: Users,
                },
            ],
        },
        {
            name: "Academics",
            icon: BookOpen,
            children: [
                {
                    name: "Academic Overview",
                    href: `/institution/${slug}/academics`,
                    icon: BookOpen,
                },
                {
                    name: "Campuses",
                    href: `/institution/${slug}/campuses`,
                    icon: Building2,
                },
                {
                    name: "Faculties",
                    href: `/institution/${slug}/faculties`,
                    icon: GraduationCap,
                },
                {
                    name: "Departments",
                    href: `/institution/${slug}/departments`,
                    icon: Building,
                },
                {
                    name: "Programmes",
                    href: `/institution/${slug}/programmes`,
                    icon: BookOpen,
                },
                {
                    name: "Academic Years",
                    href: `/institution/${slug}/academic-years`,
                    icon: CalendarDays,
                },
                {
                    name: "Academic Periods",
                    href: `/institution/${slug}/academic-periods`,
                    icon: CalendarRange,
                },
                {
                    name: "Course Catalogue",
                    href: `/institution/${slug}/courses`,
                    icon: BookOpenCheck,
                },
                {
                    name: "Students",
                    href: `/institution/${slug}/students`,
                    icon: GraduationCap,
                },
            ],
        },
        {
            name: "Admissions",
            icon: UserPlus,
            children: [
                {
                    name: "Admission Cycles",
                    href: `/institution/${slug}/admissions`,
                    icon: UserPlus,
                },
                {
                    name: "Applications",
                    href: `/institution/${slug}/applications`,
                    icon: FileText,
                },
            ],
        },
        {
            name: "Finance",
            icon: Wallet,
            children: [
                {
                    name: "Finance Overview",
                    href: `/institution/${slug}/finance`,
                    icon: Wallet,
                },
            ],
        },
        {
            name: "Library",
            icon: Library,
            children: [
                {
                    name: "Library Overview",
                    href: `/institution/${slug}/library`,
                    icon: Library,
                },
            ],
        },
        {
            name: "Reports",
            icon: ChartColumn,
            children: [
                {
                    name: "Reports Overview",
                    href: `/institution/${slug}/reports`,
                    icon: ChartColumn,
                },
            ],
        },
        {
            name: "Settings",
            icon: Settings,
            children: [
                {
                    name: "Institution Settings",
                    href: `/institution/${slug}/settings`,
                    icon: Settings,
                },
            ],
        },
    ];

    const [expandedGroups, setExpandedGroups] = useState<string[]>(() =>
        navigationGroups
            .filter((group) =>
                group.children.some(
                    (child) =>
                        pathname === child.href ||
                        pathname.startsWith(`${child.href}/`)
                )
            )
            .map((group) => group.name)
    );

    function toggleGroup(groupName: string) {
        setExpandedGroups((previous) =>
            previous.includes(groupName)
                ? previous.filter((name) => name !== groupName)
                : [...previous, groupName]
        );
    }

    const overviewActive = pathname === `/institution/${slug}`;

    return (
        <div className="space-y-2">
            <Link
                href={`/institution/${slug}`}
                className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${overviewActive
                        ? "bg-blue-600 text-white"
                        : "text-gray-300 hover:bg-white/10 hover:text-white"
                    }`}
            >
                <LayoutDashboard className="h-5 w-5" />
                Overview
            </Link>

            <div className="border-t border-white/10 pt-3">
                <p className="mb-2 px-4 text-[10px] font-semibold uppercase tracking-widest text-gray-500">
                    Institution Modules
                </p>

                {navigationGroups.map((group) => {
                    const GroupIcon = group.icon;
                    const isExpanded = expandedGroups.includes(group.name);

                    const hasActiveChild = group.children.some(
                        (child) =>
                            pathname === child.href ||
                            pathname.startsWith(`${child.href}/`)
                    );

                    return (
                        <div key={group.name}>
                            <button
                                type="button"
                                onClick={() => toggleGroup(group.name)}
                                aria-expanded={isExpanded}
                                className={`flex w-full items-center justify-between rounded-lg px-4 py-3 text-sm font-medium transition ${hasActiveChild
                                        ? "text-white"
                                        : "text-gray-300 hover:bg-white/10 hover:text-white"
                                    }`}
                            >
                                <span className="flex items-center gap-3">
                                    <GroupIcon className="h-5 w-5" />
                                    {group.name}
                                </span>

                                {isExpanded ? (
                                    <ChevronDown className="h-4 w-4" />
                                ) : (
                                    <ChevronRight className="h-4 w-4" />
                                )}
                            </button>

                            {isExpanded && (
                                <div className="ml-5 space-y-1 border-l border-white/10 py-1 pl-3">
                                    {group.children.map((child) => {
                                        const ChildIcon = child.icon;

                                        const isActive =
                                            pathname === child.href ||
                                            pathname.startsWith(
                                                `${child.href}/`
                                            );

                                        return (
                                            <Link
                                                key={child.name}
                                                href={child.href}
                                                aria-current={
                                                    isActive ? "page" : undefined
                                                }
                                                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${isActive
                                                        ? "bg-blue-600 text-white"
                                                        : "text-gray-400 hover:bg-white/10 hover:text-white"
                                                    }`}
                                            >
                                                <ChildIcon className="h-4 w-4" />
                                                {child.name}
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default function InstitutionSidebar({
    slug,
}: InstitutionSidebarProps) {
    return (
        <aside className="sticky top-0 flex h-screen w-64 shrink-0 self-start flex-col overflow-y-auto bg-[#101D3A] text-white">
            <div className="border-b border-white/10 px-6 py-6">
                <Link href="/" className="flex items-center gap-3">
                    <GraduationCap className="h-8 w-8 text-blue-400" />

                    <span className="text-xl font-bold">
                        Edu<span className="text-blue-400">Space</span>
                    </span>
                </Link>

                <p className="mt-2 text-xs text-gray-400">
                    Institution Management
                </p>
            </div>

            <nav className="flex-1 space-y-1 px-3 py-6">
                <Suspense
                    fallback={
                        <div className="px-4 py-3 text-sm text-gray-400">
                            Loading navigation...
                        </div>
                    }
                >
                    <InstitutionNavigation slug={slug} />
                </Suspense>
            </nav>

            <div className="border-t border-white/10 px-6 py-5">
                <p className="text-xs text-gray-400">
                    Powered by EduSpace
                </p>
            </div>
        </aside>
    );
}
