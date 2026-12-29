
import Link from "next/link";
import {
    ArrowRight,
    GraduationCap,
    Building2,
    BookOpen,
    Wallet,
    Users,
    ClipboardCheck,
    BarChart3,
    ShieldCheck,
    Globe2,
    CheckCircle2,
    Layers3,
    CalendarDays,
} from "lucide-react";
import CurrentYear from "@/app/components/current-year";
import MobileNavigation from "@/app/components/mobile-navigation";

const features = [
    {
        icon: GraduationCap,
        title: "Student Management",
        description:
            "Manage student profiles, admissions, enrolment, academic records and student information in one place.",
    },
    {
        icon: BookOpen,
        title: "Academic Management",
        description:
            "Organise faculties, departments, programmes, courses, academic years and semesters.",
    },
    {
        icon: Wallet,
        title: "Finance Management",
        description:
            "Manage student fees, invoices, payments, expenses and financial reporting.",
    },
    {
        icon: ClipboardCheck,
        title: "Examinations & Results",
        description:
            "Manage examinations, grading systems, results processing and academic transcripts.",
    },
    {
        icon: Users,
        title: "Staff & HR Management",
        description:
            "Manage employee records, departments, appointments and institutional staff information.",
    },
    {
        icon: BarChart3,
        title: "Reports & Analytics",
        description:
            "Turn institutional data into meaningful reports and actionable insights.",
    },
];

const institutionTypes = [
    "Universities",
    "Technical Universities",
    "University Colleges",
    "Colleges of Education",
    "Professional Institutions",
    "Other Educational Institutions",
];

export default function HomePage() {
    return (
        <main className="min-h-screen bg-white text-slate-900">

            {/* NAVIGATION */}
            <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

                    <Link href="/" className="flex items-center gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                            <GraduationCap size={25} />
                        </div>
                        <span className="text-2xl font-bold tracking-tight text-[#101D3A]">
                            Edu<span className="text-blue-600">Space</span>
                        </span>
                    </Link>

                    <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 lg:flex">
                        <a href="#features" className="hover:text-blue-600">Features</a>
                        <a href="#solutions" className="hover:text-blue-600">Solutions</a>
                        <a href="#benefits" className="hover:text-blue-600">Why EduSpace</a>
                        <a href="#pricing" className="hover:text-blue-600">Pricing</a>
                        <a href="#about" className="hover:text-blue-600">About</a>
                    </nav>

                    <div className="hidden items-center gap-4 lg:flex">
                        <Link
                            href="/login"
                            className="text-sm font-semibold text-slate-700 hover:text-blue-600"
                        >
                            Sign In
                        </Link>

                        <Link
                            href="/register"
                            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                        >
                            Get Started
                            <ArrowRight className="ml-2 inline" size={16} />
                        </Link>
                    </div>

                    <MobileNavigation />
                </div>
            </header>

            {/* HERO SECTION */}
            <section className="relative overflow-hidden bg-[#101D3A]">
                <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
                <div className="absolute -bottom-40 left-0 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl" />

                <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 py-24 lg:grid-cols-2 lg:py-32">

                    <div>
                        <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-400/10 px-4 py-2 text-sm text-blue-200">
                            <Globe2 size={16} />
                            A smarter approach to institutional management
                        </div>

                        <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
                            Transform the way you
                            <span className="text-blue-400"> manage education.</span>
                        </h1>

                        <p className="mt-7 max-w-xl text-lg leading-8 text-slate-300">
                            EduSpace brings your institution's academic, administrative
                            and financial operations together in one powerful platform.
                            Simplify processes, connect people and make better decisions.
                        </p>

                        <div className="mt-9 flex flex-col gap-4 sm:flex-row">
                            <Link
                                href="/register"
                                className="rounded-lg bg-blue-600 px-7 py-4 text-center font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-500"
                            >
                                Get Started
                                <ArrowRight className="ml-2 inline" size={18} />
                            </Link>

                            <a
                                href="#features"
                                className="rounded-lg border border-slate-500 px-7 py-4 text-center font-semibold text-white transition hover:bg-white/10"
                            >
                                Explore Features
                            </a>
                        </div>

                        <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-300">
                            <span className="flex items-center gap-2">
                                <CheckCircle2 size={17} className="text-blue-400" />
                                Integrated management
                            </span>
                            <span className="flex items-center gap-2">
                                <CheckCircle2 size={17} className="text-blue-400" />
                                Secure platform
                            </span>
                            <span className="flex items-center gap-2">
                                <CheckCircle2 size={17} className="text-blue-400" />
                                Flexible for institutions
                            </span>
                        </div>
                    </div>

                    {/* DASHBOARD PREVIEW */}
                    <div className="relative">
                        <div className="rounded-2xl border border-white/10 bg-white p-4 shadow-2xl shadow-black/30 sm:p-6">

                            <div className="flex items-center justify-between border-b pb-5">
                                <div>
                                    <p className="text-xs font-medium text-slate-400">
                                        INSTITUTION OVERVIEW
                                    </p>
                                    <h3 className="mt-1 text-lg font-bold text-[#101D3A]">
                                        Management Dashboard
                                    </h3>
                                </div>
                                <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                                    <GraduationCap size={25} />
                                </div>
                            </div>

                            <div className="mt-5 grid grid-cols-2 gap-4">
                                {[
                                    { label: "Students", value: "2,450", icon: Users },
                                    { label: "Programmes", value: "36", icon: BookOpen },
                                    { label: "Staff", value: "185", icon: Building2 },
                                    { label: "Academic Period", value: "Active", icon: CalendarDays },
                                ].map((item) => (
                                    <div key={item.label} className="rounded-xl bg-slate-50 p-4">
                                        <item.icon size={20} className="text-blue-600" />
                                        <p className="mt-4 text-xl font-bold text-[#101D3A]">
                                            {item.value}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            {item.label}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-5 rounded-xl border border-slate-100 p-4">
                                <div className="mb-4 flex items-center justify-between">
                                    <p className="font-semibold text-[#101D3A]">
                                        Institutional Operations
                                    </p>
                                    <Layers3 size={18} className="text-blue-600" />
                                </div>

                                <div className="space-y-4">
                                    {[
                                        { label: "Academic Management", width: "85%" },
                                        { label: "Student Administration", width: "72%" },
                                        { label: "Financial Operations", width: "65%" },
                                    ].map((item) => (
                                        <div key={item.label}>
                                            <div className="mb-2 flex justify-between text-xs text-slate-500">
                                                <span>{item.label}</span>
                                                <span>Overview</span>
                                            </div>
                                            <div className="h-2 rounded-full bg-slate-100">
                                                <div
                                                    className="h-2 rounded-full bg-blue-600"
                                                    style={{ width: item.width }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="mt-5 flex items-center gap-3 rounded-xl bg-blue-50 p-4">
                                <ShieldCheck className="shrink-0 text-blue-600" size={23} />
                                <p className="text-xs leading-5 text-slate-600">
                                    Centralised management with institution-specific
                                    access and data protection.
                                </p>
                            </div>

                        </div>
                    </div>

                </div>
            </section>

            {/* INTRODUCTION */}
            <section id="about" className="px-6 py-20">
                <div className="mx-auto max-w-4xl text-center">
                    <p className="font-semibold uppercase tracking-widest text-blue-600">
                        Introducing EduSpace
                    </p>

                    <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#101D3A] sm:text-4xl">
                        Everything your institution needs, in one connected space.
                    </h2>

                    <p className="mt-6 text-lg leading-8 text-slate-600">
                        Managing an educational institution involves many interconnected
                        responsibilities. EduSpace simplifies those responsibilities
                        by bringing essential institutional operations into a unified,
                        accessible and scalable environment.
                    </p>
                </div>
            </section>

            {/* FEATURES */}
            <section id="features" className="bg-slate-50 px-6 py-24">
                <div className="mx-auto max-w-7xl">

                    <div className="mx-auto max-w-2xl text-center">
                        <p className="font-semibold uppercase tracking-widest text-blue-600">
                            Platform Features
                        </p>
                        <h2 className="mt-4 text-3xl font-bold text-[#101D3A] sm:text-4xl">
                            Powerful tools for modern institutions
                        </h2>
                        <p className="mt-5 leading-7 text-slate-600">
                            Manage your institution's core activities through
                            integrated modules designed to work together.
                        </p>
                    </div>

                    <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {features.map((feature) => (
                            <div
                                key={feature.title}
                                className="rounded-2xl border border-slate-200 bg-white p-7 transition hover:-translate-y-1 hover:shadow-xl"
                            >
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                    <feature.icon size={25} />
                                </div>

                                <h3 className="mt-6 text-lg font-bold text-[#101D3A]">
                                    {feature.title}
                                </h3>

                                <p className="mt-3 text-sm leading-7 text-slate-600">
                                    {feature.description}
                                </p>

                                <a
                                    href="#solutions"
                                    className="mt-5 inline-flex items-center text-sm font-semibold text-blue-600 hover:text-blue-800"
                                >
                                    Learn more <ArrowRight className="ml-2" size={15} />
                                </a>
                            </div>
                        ))}
                    </div>

                </div>
            </section>

            {/* SOLUTIONS */}
            <section id="solutions" className="px-6 py-24">
                <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-2 lg:items-center">

                    <div>
                        <p className="font-semibold uppercase tracking-widest text-blue-600">
                            Solutions for every institution
                        </p>

                        <h2 className="mt-4 text-3xl font-bold text-[#101D3A] sm:text-4xl">
                            Designed for diverse educational environments.
                        </h2>

                        <p className="mt-6 leading-8 text-slate-600">
                            Every institution is different. EduSpace provides a flexible
                            foundation that accommodates different institutional
                            structures, academic calendars and administrative needs.
                        </p>

                        <Link
                            href="/register"
                            className="mt-8 inline-flex items-center rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
                        >
                            Register Your Institution
                            <ArrowRight className="ml-2" size={18} />
                        </Link>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        {institutionTypes.map((type) => (
                            <div
                                key={type}
                                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                            >
                                <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                                    <Building2 size={21} />
                                </div>
                                <span className="text-sm font-semibold text-[#101D3A]">
                                    {type}
                                </span>
                            </div>
                        ))}
                    </div>

                </div>
            </section>

            {/* BENEFITS */}
            <section id="benefits" className="bg-[#101D3A] px-6 py-24 text-white">
                <div className="mx-auto max-w-7xl">

                    <div className="mx-auto max-w-2xl text-center">
                        <p className="font-semibold uppercase tracking-widest text-blue-400">
                            Why EduSpace
                        </p>
                        <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
                            A smarter foundation for institutional growth.
                        </h2>
                    </div>

                    <div className="mt-14 grid gap-10 md:grid-cols-3">
                        {[
                            {
                                icon: Layers3,
                                title: "Integrated Operations",
                                description:
                                    "Connect academic, administrative and financial activities in one platform.",
                            },
                            {
                                icon: ShieldCheck,
                                title: "Security & Separation",
                                description:
                                    "Give each institution its own protected workspace and controlled user access.",
                            },
                            {
                                icon: BarChart3,
                                title: "Better Decisions",
                                description:
                                    "Access organised information and reports to support institutional planning.",
                            },
                        ].map((item) => (
                            <div key={item.title} className="text-center">
                                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600/20 text-blue-400">
                                    <item.icon size={30} />
                                </div>
                                <h3 className="mt-6 text-xl font-bold">{item.title}</h3>
                                <p className="mt-3 leading-7 text-slate-300">
                                    {item.description}
                                </p>
                            </div>
                        ))}
                    </div>

                </div>
            </section>

            {/* PRICING PREVIEW */}
            <section id="pricing" className="px-6 py-24">
                <div className="mx-auto max-w-3xl text-center">
                    <p className="font-semibold uppercase tracking-widest text-blue-600">
                        Flexible Plans
                    </p>

                    <h2 className="mt-4 text-3xl font-bold text-[#101D3A] sm:text-4xl">
                        A plan that grows with your institution.
                    </h2>

                    <p className="mt-5 leading-8 text-slate-600">
                        Whether you are a small educational institution or a large
                        university, EduSpace is being designed to support your
                        institution's changing needs.
                    </p>

                    <p className="mt-5 text-sm text-slate-500">
                        Subscription packages and pricing will be announced soon.
                    </p>
                </div>
            </section>

            {/* CALL TO ACTION */}
            <section className="px-6 pb-24">
                <div className="mx-auto max-w-7xl rounded-2xl bg-blue-600 px-8 py-16 text-center text-white sm:px-16">

                    <h2 className="text-3xl font-bold sm:text-4xl">
                        Ready to transform your institution?
                    </h2>

                    <p className="mx-auto mt-5 max-w-2xl leading-7 text-blue-100">
                        Take the next step towards simpler, smarter and more
                        connected institutional management.
                    </p>

                    <Link
                        href="/register"
                        className="mt-9 inline-flex items-center rounded-lg bg-white px-7 py-4 font-semibold text-blue-700 transition hover:bg-blue-50"
                    >
                        Get Started with EduSpace
                        <ArrowRight className="ml-2" size={18} />
                    </Link>

                </div>
            </section>

            {/* FOOTER */}
            <footer className="bg-[#101D3A] px-6 py-12 text-white">
                <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-4">

                    <div className="md:col-span-2">
                        <Link href="/" className="flex items-center gap-2">
                            <div className="rounded-lg bg-blue-600 p-2">
                                <GraduationCap size={24} />
                            </div>
                            <span className="text-2xl font-bold">
                                Edu<span className="text-blue-400">Space</span>
                            </span>
                        </Link>

                        <p className="mt-5 max-w-md text-sm leading-7 text-slate-300">
                            An integrated institutional management platform
                            designed to simplify educational administration and
                            support institutional growth.
                        </p>
                    </div>

                    <div>
                        <h4 className="font-bold">Platform</h4>
                        <div className="mt-5 space-y-3 text-sm text-slate-300">
                            <p><a href="#features" className="hover:text-white">Features</a></p>
                            <p><a href="#solutions" className="hover:text-white">Solutions</a></p>
                            <p><a href="#pricing" className="hover:text-white">Pricing</a></p>
                        </div>
                    </div>

                    <div>
                        <h4 className="font-bold">Account</h4>
                        <div className="mt-5 space-y-3 text-sm text-slate-300">
                            <p><Link href="/register" className="hover:text-white">Register Institution</Link></p>
                            <p><Link href="/login" className="hover:text-white">Sign In</Link></p>
                            <p><a href="#about" className="hover:text-white">About EduSpace</a></p>
                        </div>
                    </div>

                </div>

                <div className="mx-auto mt-12 max-w-7xl border-t border-slate-700 pt-6 text-center text-sm text-slate-400">
                    © <CurrentYear /> EduSpace. All rights reserved.
                </div>
            </footer>

        </main>
    );
}
