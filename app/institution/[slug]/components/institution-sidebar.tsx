"use client";

import { Suspense } from "react";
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
} from "lucide-react";

interface InstitutionSidebarProps {
    slug: string;
}

interface InstitutionNavigationProps {
    slug: string;
    pathname: string;
}

function InstitutionNavigation({
    slug,
    pathname,
}: InstitutionNavigationProps) {
    const navigation = [
        {
            name: "Overview",
            href: `/institution/${slug}`,
            icon: LayoutDashboard,
        },
        {
            name: "People",
            href: `/institution/${slug}/people`,
            icon: Users,
        },
        {
            name: "Academics",
            href: `/institution/${slug}/academics`,
            icon: BookOpen,
        },
        { name: "Campuses",
            href: `/institution/${slug}/campuses`,
            icon: Building2 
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
            name: "Admissions",
            href: `/institution/${slug}/admissions`,
            icon: UserPlus,
        },

        {
            name: "Applications",
            href: `/institution/${slug}/applications`,
            icon: FileText,
        },
        
        {
            name: "Finance",
            href: `/institution/${slug}/finance`,
            icon: Wallet,
        },
        {
            name: "Library",
            href: `/institution/${slug}/library`,
            icon: Library,
        },
        {
            name: "Reports",
            href: `/institution/${slug}/reports`,
            icon: ChartColumn,
        },
        {
            name: "Settings",
            href: `/institution/${slug}/settings`,
            icon: Settings,
        },
    ];

    return (
        <>
            {navigation.map((item) => {
                const Icon = item.icon;
                const isActive =
                    pathname === item.href ||
                    (item.name !== "Overview" &&
                        pathname.startsWith(`${item.href}/`));

                return (
                    <Link
                        key={item.name}
                        href={item.href}
                        aria-current={isActive ? "page" : undefined}
                        className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${isActive
                                ? "bg-blue-600 text-white"
                                : "text-gray-300 hover:bg-white/10 hover:text-white"
                            }`}
                    >
                        <Icon className="h-5 w-5" />
                        {item.name}
                    </Link>
                );
            })}
        </>
    );
}

function ActiveInstitutionNavigation({ slug }: InstitutionSidebarProps) {
    const pathname = usePathname();

    return <InstitutionNavigation slug={slug} pathname={pathname} />;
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
                        <InstitutionNavigation slug={slug} pathname="" />
                    }
                >
                    <ActiveInstitutionNavigation slug={slug} />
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