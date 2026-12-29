
import {
    LayoutDashboard,
    Building2,
    Users,
    GraduationCap,
    BookOpen,
    CreditCard,
    Settings,
    ShieldCheck,
    Bell,
    Search,
    Plus,
    Activity,
    Globe,
} from "lucide-react";
import CurrentYear from "@/app/components/current-year";

const navigation = [
    { label: "Dashboard", icon: LayoutDashboard, active: true },
    { label: "Institutions", icon: Building2 },
    { label: "Users & Access", icon: Users },
    { label: "Academics", icon: GraduationCap },
    { label: "Programmes & Courses", icon: BookOpen },
    { label: "Finance", icon: CreditCard },
];

const stats = [
    {
        label: "Total Institutions",
        value: "0",
        note: "Registered institutions",
        icon: Building2,
        color: "bg-blue-50 text-blue-600",
    },
    {
        label: "Total Users",
        value: "0",
        note: "Across all institutions",
        icon: Users,
        color: "bg-purple-50 text-purple-600",
    },
    {
        label: "Active Students",
        value: "0",
        note: "Currently enrolled",
        icon: GraduationCap,
        color: "bg-emerald-50 text-emerald-600",
    },
    {
        label: "Programmes",
        value: "0",
        note: "Academic programmes",
        icon: BookOpen,
        color: "bg-orange-50 text-orange-600",
    },
];

export default function Home() {
    return (
        <div className="min-h-screen bg-slate-50 text-slate-800">

            <div className="flex min-h-screen">

                {/* SIDEBAR */}
                <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:flex lg:flex-col">

                    <div className="flex h-20 items-center gap-3 border-b border-slate-100 px-6">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                            <GraduationCap size={25} />
                        </div>

                        <div>
                            <h1 className="text-xl font-bold tracking-tight">
                                EduSpace
                            </h1>
                            <p className="text-xs text-slate-500">
                                Education Management
                            </p>
                        </div>
                    </div>

                    <div className="px-4 py-6">
                        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Main Menu
                        </p>

                        <nav className="space-y-1">
                            {navigation.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <div
                                        key={item.label}
                                        className={`flex cursor-default items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium ${item.active
                                            ? "bg-blue-50 text-blue-700"
                                            : "text-slate-600"
                                            }`}
                                    >
                                        <Icon size={19} />
                                        {item.label}
                                    </div>
                                );
                            })}
                        </nav>
                    </div>

                    <div className="mt-auto p-4">
                        <div className="rounded-xl bg-slate-50 p-4">
                            <div className="mb-2 flex items-center gap-2">
                                <ShieldCheck size={18} className="text-blue-600" />
                                <span className="text-sm font-semibold">
                                    Platform Admin
                                </span>
                            </div>

                            <p className="text-xs leading-5 text-slate-500">
                                Manage institutions, users and the EduSpace platform.
                            </p>
                        </div>

                        <div className="mt-4 flex items-center gap-3 border-t border-slate-100 px-2 pt-4">
                            <Settings size={19} className="text-slate-500" />
                            <span className="text-sm text-slate-600">
                                Settings
                            </span>
                        </div>
                    </div>
                </aside>

                {/* MAIN CONTENT */}
                <main className="min-w-0 flex-1">

                    {/* TOP BAR */}
                    <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 md:px-8">

                        <div>
                            <p className="text-sm text-slate-500">
                                EduSpace Platform
                            </p>
                            <h2 className="text-lg font-semibold">
                                Administrator Dashboard
                            </h2>
                        </div>

                        <div className="flex items-center gap-3">

                            <div className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 md:flex">
                                <Search size={17} className="text-slate-400" />
                                <span className="text-sm text-slate-400">
                                    Search...
                                </span>
                            </div>

                            <button
                                type="button"
                                aria-label="Notifications"
                                className="relative rounded-lg border border-slate-200 p-2 text-slate-600"
                            >
                                <Bell size={19} />
                            </button>

                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                                EA
                            </div>
                        </div>
                    </header>

                    {/* DASHBOARD BODY */}
                    <div className="mx-auto max-w-7xl space-y-8 p-5 md:p-8">

                        {/* WELCOME */}
                        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div>
                                <h2 className="text-2xl font-bold tracking-tight">
                                    Welcome to EduSpace
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Here's an overview of your education management platform.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
                            >
                                <Plus size={18} />
                                Register Institution
                            </button>
                        </section>

                        {/* STATISTICS */}
                        <section>
                            <div className="mb-4 flex items-center justify-between">
                                <h3 className="font-semibold">Platform Overview</h3>
                                <span className="text-xs text-slate-400">
                                    Current records
                                </span>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                {stats.map((stat) => {
                                    const Icon = stat.icon;

                                    return (
                                        <div
                                            key={stat.label}
                                            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm text-slate-500">
                                                    {stat.label}
                                                </span>

                                                <div className={`rounded-lg p-2 ${stat.color}`}>
                                                    <Icon size={20} />
                                                </div>
                                            </div>

                                            <h3 className="mt-5 text-3xl font-bold">
                                                {stat.value}
                                            </h3>

                                            <p className="mt-1 text-xs text-slate-400">
                                                {stat.note}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>

                        {/* LOWER DASHBOARD */}
                        <section className="grid gap-5 xl:grid-cols-3">

                            <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-2">

                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="font-semibold">
                                            Institution Management
                                        </h3>
                                        <p className="mt-1 text-sm text-slate-500">
                                            Manage institutions registered on EduSpace.
                                        </p>
                                    </div>

                                    <Building2 size={23} className="text-blue-600" />
                                </div>

                                <div className="mt-8 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 px-5 py-10 text-center">

                                    <div className="rounded-full bg-blue-50 p-4">
                                        <Building2 size={28} className="text-blue-600" />
                                    </div>

                                    <h4 className="mt-4 font-semibold">
                                        No institutions registered yet
                                    </h4>

                                    <p className="mt-2 max-w-sm text-sm text-slate-500">
                                        Institutions registered on EduSpace will appear here.
                                        Start by registering your first institution.
                                    </p>
                                </div>
                            </div>

                            <div className="rounded-xl border border-slate-200 bg-white p-6">

                                <div className="flex items-center gap-2">
                                    <Activity size={20} className="text-blue-600" />
                                    <h3 className="font-semibold">
                                        Platform Activity
                                    </h3>
                                </div>

                                <div className="mt-8 flex flex-col items-center justify-center py-8 text-center">
                                    <Globe size={30} className="text-slate-300" />

                                    <p className="mt-3 text-sm font-medium">
                                        No activity recorded
                                    </p>

                                    <p className="mt-1 text-xs text-slate-400">
                                        Platform activities will appear here.
                                    </p>
                                </div>
                            </div>
                        </section>

                        {/* FOOTER */}
                        <footer className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row">
                            <p>© <CurrentYear />EduSpace. All rights reserved.</p>
                            <p>Education Management Platform</p>
                        </footer>

                    </div>
                </main>
            </div>
        </div>
    );
}
