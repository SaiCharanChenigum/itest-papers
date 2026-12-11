"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Package,
    Crown,
    IndianRupee,
    Sparkles,
    Shapes,
    Image as ImageIcon,
    BookOpen,
    Share2,
    Newspaper,
    User,
    LogOut,
    Menu,
    X,
    ExternalLink,
    ShieldCheck,
    ChevronRight,
} from "lucide-react";

interface AdminShellProps {
    user: {
        name?: string | null;
        email?: string | null;
        image?: string | null;
        role?: string;
    };
    children: React.ReactNode;
}

const navItems = [
    { id: "orders", label: "Orders", fullLabel: "Delivery Orders", icon: Package, badge: "Physical" },
    { id: "subscriptions", label: "Subscriptions", fullLabel: "Student Subscriptions", icon: Crown, badge: "1-Year" },
    { id: "pricing-rates", label: "Pricing", fullLabel: "Pricing Rates", icon: IndianRupee },
    { id: "hero-image", label: "Hero Image", fullLabel: "Hero Image", icon: Sparkles },
    { id: "homepage-banner", label: "Custom Banner", fullLabel: "Banner Studio", icon: Shapes },
    { id: "preview-materials", label: "Previews", fullLabel: "Homepage Previews", icon: ImageIcon },
    { id: "content-manager", label: "Curriculum", fullLabel: "Curriculum Content", icon: BookOpen },
    { id: "blogs", label: "Blog", fullLabel: "Blog Posts", icon: Newspaper },
    { id: "social-links", label: "Social Links", fullLabel: "Social Links", icon: Share2 },
];

export default function AdminShell({ user, children }: AdminShellProps) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [activeSection, setActiveSection] = useState("orders");
    const pathname = usePathname();

    // Track active hash / scroll target
    useEffect(() => {
        const handleHashChange = () => {
            const hash = window.location.hash.replace("#", "");
            if (hash) setActiveSection(hash);
        };
        handleHashChange();
        window.addEventListener("hashchange", handleHashChange);
        return () => window.removeEventListener("hashchange", handleHashChange);
    }, []);

    const scrollToSection = (id: string) => {
        setActiveSection(id);
        setMobileOpen(false);
        const elem = document.getElementById(id);
        if (elem) {
            const yOffset = -90; // offset for sticky headers
            const y = elem.getBoundingClientRect().top + window.pageYOffset + yOffset;
            window.scrollTo({ top: y, behavior: "smooth" });
            window.history.pushState(null, "", `#${id}`);
        }
    };

    return (
        <div className="flex min-h-screen bg-slate-50/50">
            {/* Desktop Sidebar (hidden on mobile, visible on md+) */}
            <aside className="w-64 border-r border-slate-200 bg-white hidden md:flex flex-col fixed inset-y-0 left-0 z-40">
                {/* Brand Header */}
                <div className="h-16 px-6 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-sm">
                            <ShieldCheck className="h-5 w-5 text-teal-400" />
                        </div>
                        <div>
                            <span className="font-bold text-slate-900 text-sm tracking-tight block">iTestPapers</span>
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-teal-600 block -mt-0.5">Admin Portal</span>
                        </div>
                    </div>
                </div>

                {/* Navigation Links */}
                <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto">
                    <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Management
                    </div>
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = activeSection === item.id;
                        return (
                            <button
                                key={item.id}
                                onClick={() => scrollToSection(item.id)}
                                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-medium rounded-xl transition-all ${
                                    isActive
                                        ? "bg-slate-900 text-white shadow-sm font-semibold"
                                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                                }`}
                            >
                                <span className="flex items-center gap-3">
                                    <Icon className={`h-4 w-4 ${isActive ? "text-teal-400" : "text-slate-400"}`} />
                                    {item.fullLabel}
                                </span>
                                {item.badge && (
                                    <span
                                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                                            isActive
                                                ? "bg-slate-800 text-teal-300 border border-slate-700"
                                                : "bg-slate-100 text-slate-600"
                                        }`}
                                    >
                                        {item.badge}
                                    </span>
                                )}
                            </button>
                        );
                    })}

                    <div className="pt-4 pb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Quick Links
                    </div>
                    <Link
                        href="/dashboard"
                        className="w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-medium rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                    >
                        <span className="flex items-center gap-3">
                            <User className="h-4 w-4 text-slate-400" />
                            Student Dashboard
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                    </Link>
                </nav>

                {/* Admin Profile & Logout Footer */}
                <div className="p-3.5 border-t border-slate-100 bg-slate-50/50">
                    <div className="flex items-center gap-3 px-2 py-2">
                        <div className="h-9 w-9 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
                            {user.name ? user.name.slice(0, 2).toUpperCase() : "AD"}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{user.name || "Administrator"}</p>
                            <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                        </div>
                    </div>
                    <button
                        onClick={() => signOut({ callbackUrl: "/logout-success" })}
                        className="mt-2 w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 rounded-lg transition-colors border border-rose-100"
                    >
                        <LogOut className="h-3.5 w-3.5" />
                        Log Out
                    </button>
                </div>
            </aside>

            {/* Main Area */}
            <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
                {/* Mobile Top Header (hidden on md+) */}
                <header className="sticky top-0 z-50 bg-white border-b border-slate-200 md:hidden">
                    <div className="flex items-center justify-between h-14 px-4">
                        <div className="flex items-center gap-2.5">
                            <div className="h-8 w-8 rounded-lg bg-slate-900 flex items-center justify-center text-white">
                                <ShieldCheck className="h-4 w-4 text-teal-400" />
                            </div>
                            <div>
                                <span className="font-bold text-slate-900 text-sm block leading-tight">Admin Portal</span>
                                <span className="text-[10px] text-slate-500 font-medium">iTestPapers</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setMobileOpen(!mobileOpen)}
                                className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
                                aria-label="Toggle Navigation"
                            >
                                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                            </button>
                        </div>
                    </div>

                    {/* Mobile Horizontal Quick-Action Pill Bar */}
                    <div className="border-t border-slate-100 bg-slate-50/90 px-3 py-1.5 overflow-x-auto no-scrollbar flex items-center gap-1.5 text-xs">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const isActive = activeSection === item.id;
                            return (
                                <button
                                    key={item.id}
                                    onClick={() => scrollToSection(item.id)}
                                    className={`shrink-0 flex items-center gap-1.5 px-3 py-1 rounded-full font-medium transition-all ${
                                        isActive
                                            ? "bg-slate-900 text-white shadow-xs font-semibold"
                                            : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                                    }`}
                                >
                                    <Icon className="h-3 w-3" />
                                    <span>{item.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Mobile Drawer Slide-down Menu */}
                    <AnimatePresence>
                        {mobileOpen && (
                          <>
                            {/* Darkened Backdrop */}
                            <motion.div
                                key="admin-backdrop"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="fixed inset-0 top-[90px] bg-black/70 z-40 backdrop-blur-xs"
                                onClick={() => setMobileOpen(false)}
                                aria-hidden="true"
                            />

                            {/* Sliding Menu Card */}
                            <motion.div
                                key="admin-drawer"
                                initial={{ y: "-100%" }}
                                animate={{ y: "0%" }}
                                exit={{ y: "-100%" }}
                                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                                className="absolute top-full left-0 right-0 z-50 bg-white border-b border-slate-200 shadow-2xl max-h-[calc(100vh-6rem)] overflow-y-auto"
                            >
                                <div className="p-4 divide-y divide-slate-100">
                                    <div className="pb-3">
                                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 px-1">
                                            Admin Navigation
                                        </p>
                                        <div className="space-y-1">
                                            {navItems.map((item) => {
                                                const Icon = item.icon;
                                                const isActive = activeSection === item.id;
                                                return (
                                                    <button
                                                        key={item.id}
                                                        onClick={() => scrollToSection(item.id)}
                                                        className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-xl transition-all ${
                                                            isActive
                                                                ? "bg-slate-900 text-white font-semibold"
                                                                : "text-slate-700 hover:bg-slate-100 active:bg-slate-200"
                                                        }`}
                                                    >
                                                        <span className="flex items-center gap-3">
                                                            <Icon className={`h-4 w-4 ${isActive ? "text-teal-400" : "text-slate-500"}`} />
                                                            {item.fullLabel}
                                                        </span>
                                                        <ChevronRight className="h-4 w-4 opacity-40" />
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Quick links & profile */}
                                    <div className="pt-3 space-y-2">
                                        <Link
                                            href="/dashboard"
                                            onClick={() => setMobileOpen(false)}
                                            className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-xl text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200"
                                        >
                                            <span className="flex items-center gap-3">
                                                <User className="h-4 w-4 text-slate-600" />
                                                Switch to Student Dashboard
                                            </span>
                                            <ExternalLink className="h-4 w-4 text-slate-400" />
                                        </Link>

                                        <button
                                            onClick={() => signOut({ callbackUrl: "/logout-success" })}
                                            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl border border-rose-200 transition-colors"
                                        >
                                            <LogOut className="h-4 w-4" />
                                            Log Out of Admin
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                          </>
                        )}
                    </AnimatePresence>
                </header>

                {/* Content Area */}
                <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
                    {children}
                </main>
            </div>
        </div>
    );
}

