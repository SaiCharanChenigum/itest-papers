"use client";

import { useState } from "react";
import Link from "next/link";
import { 
    Package, 
    ShoppingCart, 
    Check, 
    Search, 
    Truck, 
    BookOpen, 
    ArrowRight, 
    Layers, 
    CheckCircle2,
    ArrowLeft,
    Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/context/CartContext";

export interface ChapterOrderItem {
    id: string;
    title: string;
    subjectId: string;
    subjectName: string;
    subjectClass: number;
    board?: string | null;
}

export interface PastOrder {
    id: string;
    orderNumber: string;
    status: string;
    totalAmount: number;
    deliveryFee: number;
    createdAt: string;
    city: string;
    state: string;
    items: Array<{
        title: string;
        quantity: number;
    }>;
}

interface StudyMaterialOrderCenterProps {
    chapters: ChapterOrderItem[];
    pastOrders?: PastOrder[];
}

export default function StudyMaterialOrderCenter({ chapters, pastOrders = [] }: StudyMaterialOrderCenterProps) {
    const { addToCart, cartItems, cartCount, cartTotal } = useCart();
    // Do NOT select "ALL" initially — user selects a subject first or searches
    const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState<string>("");
    const [addingId, setAddingId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<"catalog" | "orders">("catalog");

    // Group subjects neatly with class and count
    const subjectsMap = new Map<string, { label: string; class: number; name: string; count: number }>();
    chapters.forEach((ch) => {
        const label = `Class ${ch.subjectClass} ${ch.subjectName}`;
        const existing = subjectsMap.get(label);
        if (existing) {
            existing.count += 1;
        } else {
            subjectsMap.set(label, {
                label,
                class: ch.subjectClass,
                name: ch.subjectName,
                count: 1
            });
        }
    });

    // Sorted: Class 9 Biology, Class 9 Chemistry, Class 10 Biology, Class 10 Chemistry
    const subjectsList = Array.from(subjectsMap.values()).sort((a, b) => {
        if (a.class !== b.class) return a.class - b.class;
        return a.name.localeCompare(b.name);
    });

    // Filter chapters based on selected subject or search query
    const filteredChapters = chapters.filter((ch) => {
        const subjectLabel = `Class ${ch.subjectClass} ${ch.subjectName}`;
        const matchesSubject = selectedSubject ? subjectLabel === selectedSubject : false;
        const matchesQuery = searchQuery.trim().length > 0 && (
            ch.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            ch.subjectName.toLowerCase().includes(searchQuery.toLowerCase())
        );

        if (searchQuery.trim().length > 0) {
            return matchesQuery && (!selectedSubject || matchesSubject);
        }

        return matchesSubject;
    });

    const handleAdd = async (chapterId: string) => {
        setAddingId(chapterId);
        await addToCart(chapterId);
        setAddingId(null);
    };

    return (
        <section id="study-materials" className="space-y-6 pt-4">
            {/* Header Title & Subtitle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
                <div>
                    <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                        <Truck className="w-5 h-5 text-teal-600" />
                        Order Printed Study Materials
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        High-quality spiral-bound revision notes & answer keys delivered to your doorstep for ₹99 / chapter.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveTab("catalog")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                            activeTab === "catalog"
                                ? "bg-teal-600 text-white shadow-xs"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                    >
                        Order Chapters ({chapters.length})
                    </button>
                    {pastOrders.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setActiveTab("orders")}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 ${
                                activeTab === "orders"
                                    ? "bg-teal-600 text-white shadow-xs"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                        >
                            <Package className="w-3.5 h-3.5" />
                            My Deliveries ({pastOrders.length})
                        </button>
                    )}
                </div>
            </div>

            {/* Cart Status Banner (Shown if user has items in cart) */}
            {cartCount > 0 && (
                <div className="bg-gradient-to-r from-teal-500 to-emerald-600 rounded-2xl p-4 text-white shadow-md flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
                            <ShoppingCart className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <p className="font-bold text-sm">
                                {cartCount} {cartCount === 1 ? "Chapter" : "Chapters"} ready in your cart
                            </p>
                            <p className="text-xs text-teal-100">
                                Total: ₹{cartTotal} • Free delivery on all study booklets
                            </p>
                        </div>
                    </div>
                    <Link
                        href="/cart"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-teal-800 font-bold text-xs sm:text-sm hover:bg-teal-50 transition-colors shadow-sm"
                    >
                        View Cart & Checkout <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>
            )}

            {activeTab === "catalog" ? (
                <div className="space-y-6">
                    {/* Toolbar: Navigation Pills & Search Bar */}
                    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                        {/* Subject Filter Pills */}
                        <div className="flex flex-wrap items-center gap-1.5">
                            {subjectsList.map((sub) => {
                                const isSelected = selectedSubject === sub.label;
                                return (
                                    <button
                                        key={sub.label}
                                        type="button"
                                        onClick={() => setSelectedSubject(sub.label)}
                                        className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                                            isSelected
                                                ? "bg-slate-900 text-white shadow-xs"
                                                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300"
                                        }`}
                                    >
                                        <span>{sub.label}</span>
                                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                                            isSelected ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-500"
                                        }`}>
                                            {sub.count}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Search Input */}
                        <div className="relative min-w-[240px]">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search any chapter title..."
                                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                            />
                        </div>
                    </div>

                    {/* VIEW 1: Initial Subject Selection Cards (Shown when no subject is picked and no search is typed) */}
                    {!selectedSubject && !searchQuery ? (
                        <div className="space-y-4">
                            <div className="p-4 rounded-xl bg-teal-50/60 border border-teal-100 flex items-center justify-between text-xs text-teal-800">
                                <span className="font-semibold flex items-center gap-1.5">
                                    <Sparkles className="w-4 h-4 text-teal-600" />
                                    Select a subject to view its chapters:
                                </span>
                                <span className="text-teal-600 font-medium">₹99 per printed chapter</span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                {subjectsList.map((sub) => {
                                    const isBio = sub.name.toLowerCase().includes("bio");
                                    return (
                                        <div
                                            key={sub.label}
                                            onClick={() => setSelectedSubject(sub.label)}
                                            className="group bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:shadow-md hover:border-teal-500/50 cursor-pointer transition-all flex flex-col justify-between"
                                        >
                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                                        ICSE Class {sub.class}
                                                    </span>
                                                    <span className="text-xl">
                                                        {isBio ? "🧬" : "🧪"}
                                                    </span>
                                                </div>

                                                <div>
                                                    <h3 className="font-bold text-base text-slate-900 group-hover:text-teal-600 transition-colors">
                                                        {sub.name}
                                                    </h3>
                                                    <p className="text-xs text-slate-500 mt-1">
                                                        Class {sub.class} Curriculum
                                                    </p>
                                                </div>

                                                <div className="pt-2 text-xs text-slate-600 space-y-1">
                                                    <div className="flex items-center justify-between">
                                                        <span>Available Sets:</span>
                                                        <span className="font-bold text-slate-900">{sub.count} Chapters</span>
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <span>Price per chapter:</span>
                                                        <span className="font-bold text-teal-700 font-mono">₹99</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="pt-4 mt-4 border-t border-slate-100">
                                                <button
                                                    type="button"
                                                    className="w-full py-2 rounded-xl bg-slate-50 group-hover:bg-teal-600 text-slate-700 group-hover:text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                                                >
                                                    <span>View {sub.count} Chapters</span>
                                                    <ArrowRight className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        /* VIEW 2: Selected Subject's Chapters (or Global Search Results) */
                        <div className="space-y-4">
                            {/* Breadcrumb / Active Header */}
                            <div className="flex items-center justify-between bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200 text-xs">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedSubject(null);
                                            setSearchQuery("");
                                        }}
                                        className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:text-teal-900 hover:underline"
                                    >
                                        <ArrowLeft className="w-3.5 h-3.5" /> All Subjects
                                    </button>
                                    <span className="text-slate-300">/</span>
                                    <span className="font-bold text-slate-900">
                                        {searchQuery.trim().length > 0 
                                            ? `Search results for "${searchQuery}"`
                                            : selectedSubject}
                                    </span>
                                </div>

                                <span className="text-slate-500 font-medium">
                                    Showing {filteredChapters.length} {filteredChapters.length === 1 ? "chapter" : "chapters"}
                                </span>
                            </div>

                            {/* Chapters Grid */}
                            {filteredChapters.length === 0 ? (
                                <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-200 p-6">
                                    <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                                    <p className="text-sm font-semibold text-slate-700">No chapters found</p>
                                    <p className="text-xs text-slate-400 mt-1">Try resetting the filter or changing your search.</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {filteredChapters.map((ch) => {
                                        const inCart = cartItems.some((item) => item.chapterId === ch.id);
                                        const isAdding = addingId === ch.id;

                                        return (
                                            <div
                                                key={ch.id}
                                                className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
                                            >
                                                <div className="space-y-3">
                                                    {/* Badge */}
                                                    <div className="flex items-center justify-between">
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-200/60">
                                                            <Layers className="w-3 h-3 text-teal-600" />
                                                            Class {ch.subjectClass} {ch.subjectName}
                                                        </span>
                                                        <span className="font-bold text-sm text-slate-900 font-mono">
                                                            ₹99
                                                        </span>
                                                    </div>

                                                    {/* Chapter Title */}
                                                    <h4 className="font-bold text-sm text-slate-900 leading-snug line-clamp-2">
                                                        {ch.title}
                                                    </h4>

                                                    {/* Inclusions */}
                                                    <div className="space-y-1 text-xs text-slate-500">
                                                        <div className="flex items-center gap-1.5">
                                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                                            <span>Spiral-bound printed study notes</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                                            <span>Solved practice test questions</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Action Button */}
                                                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                                                    {inCart ? (
                                                        <>
                                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                                                                <Check className="w-3.5 h-3.5" /> Added to Cart
                                                            </span>
                                                            <Link
                                                                href="/cart"
                                                                className="text-xs font-semibold text-teal-700 hover:text-teal-900 flex items-center gap-0.5"
                                                            >
                                                                View Cart <ArrowRight className="w-3 h-3" />
                                                            </Link>
                                                        </>
                                                    ) : (
                                                        <Button
                                                            size="sm"
                                                            onClick={() => handleAdd(ch.id)}
                                                            disabled={isAdding}
                                                            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs h-9 rounded-xl flex items-center justify-center gap-1.5 shadow-2xs"
                                                        >
                                                            {isAdding ? (
                                                                <>
                                                                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                                    <span>Adding...</span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <ShoppingCart className="w-3.5 h-3.5" />
                                                                    <span>Add to Cart (₹99)</span>
                                                                </>
                                                            )}
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            ) : (
                /* Past Deliveries View */
                <div className="space-y-4">
                    {pastOrders.length === 0 ? (
                        <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-200 p-6">
                            <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                            <p className="text-sm font-semibold text-slate-700">No past orders yet</p>
                            <p className="text-xs text-slate-400 mt-1">Once you order printed booklets, track your shipment here.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {pastOrders.map((order) => {
                                const formattedDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric"
                                });

                                const statusColor = 
                                    order.status === "DELIVERED"
                                        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                        : order.status === "SHIPPED"
                                        ? "bg-sky-100 text-sky-800 border-sky-200"
                                        : "bg-amber-100 text-amber-800 border-amber-200";

                                return (
                                    <div
                                        key={order.id}
                                        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3"
                                    >
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                                            <div>
                                                <span className="font-mono text-xs font-bold text-slate-700">
                                                    Order #{order.orderNumber}
                                                </span>
                                                <p className="text-xs text-slate-400 mt-0.5">
                                                    Placed on {formattedDate} • Destination: {order.city}, {order.state}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border uppercase tracking-wider ${statusColor}`}>
                                                    {order.status}
                                                </span>
                                                <span className="font-bold text-sm text-slate-900 font-mono">
                                                    ₹{order.totalAmount}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="space-y-1">
                                            <p className="text-xs font-semibold text-slate-600">Ordered Chapters:</p>
                                            <ul className="text-xs text-slate-500 list-disc list-inside space-y-0.5">
                                                {order.items.map((item, idx) => (
                                                    <li key={idx}>
                                                        {item.title} <span className="text-slate-400">× {item.quantity}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
