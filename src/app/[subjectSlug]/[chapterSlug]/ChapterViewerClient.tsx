"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
    Lock,
    Download,
    FileText,
    CheckCircle2,
    Clock,
    ShoppingCart,
    Truck,
    Package,
    X,
    Check,
    ArrowRight,
    Loader2
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { NavButton } from "@/components/ui/NavButton";
import { useCart } from "@/context/CartContext";
import { useUnlock } from "@/context/UnlockContext";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import dynamic from "next/dynamic";

// Dynamic import for the PDF viewer to prevent "canvas" error and SSR issues
const DynamicPDFViewer = dynamic(() => import("@/components/pdf/DynamicPDFViewer"), {
    ssr: false,
    loading: () => <div className="w-full h-full bg-slate-100 animate-pulse flex items-center justify-center text-slate-400">Loading PDF Viewer...</div>
});

interface ContentItem {
    id: string;
    title: string;
    type: string;
    fileUrl: string;
    isFree: boolean;
    exists: boolean;
    isComingSoon?: boolean;
    hasTopicAccess?: boolean;
    isPaidUnlocked?: boolean;
    price?: number | null;
}

interface ChapterViewerClientProps {
    contents: ContentItem[];
    hasPremiumAccess: boolean;
    chapterId?: string;
    chapterTitle?: string;
    subjectName?: string;
    subjectClass?: number;
    board?: string;
    subjectSlug?: string;
    printedStandardPrice?: number;
    printedUnlockedPrice?: number;
}

export default function ChapterViewerClient({
    contents,
    hasPremiumAccess,
    chapterId,
    chapterTitle,
    subjectName,
    subjectClass,
    board = "ICSE",
    subjectSlug,
    printedStandardPrice = 99,
    printedUnlockedPrice = 79,
}: ChapterViewerClientProps) {
    const searchParams = useSearchParams();
    const initialTab = searchParams.get("tab");
    const { addToCart } = useCart();
    const { openChapterUnlockModal } = useUnlock();
    const { data: session } = useSession();
    
    const [activeIndex, setActiveIndex] = useState(() => {
        if (initialTab) {
            const index = contents.findIndex(c => c.type === initialTab);
            return index !== -1 ? index : 0;
        }
        return 0;
    });
    const [completedItems, setCompletedItems] = useState<Set<string>>(new Set());
    const activeItem = contents[activeIndex];

    // Modal state for Add to Cart
    const [isCartModalOpen, setIsCartModalOpen] = useState(false);
    const [selectedSlotTypes, setSelectedSlotTypes] = useState<Set<string>>(new Set());
    const [isAdding, setIsAdding] = useState(false);
    const [addSuccess, setAddSuccess] = useState(false);

    const canAccessItem = hasPremiumAccess || activeItem?.isFree || Boolean(activeItem?.hasTopicAccess);

    // Open Topic Unlock Modal for this chapter
    const handleOpenUnlockModal = () => {
        if (!chapterId) return;
        const topics = contents
            .filter((c) => !c.isComingSoon)
            .map((c) => ({
                contentId: c.id,
                title: c.title,
                type: c.type,
                label: formatSlotLabel(c.type),
                exists: c.exists,
                isUnlocked: hasPremiumAccess || c.isFree || Boolean(c.hasTopicAccess),
                price: c.price !== null && c.price !== undefined ? Number(c.price) : null,
            }));

        openChapterUnlockModal({
            chapterId,
            chapterTitle: chapterTitle || "Chapter",
            subjectName: subjectName || "",
            subjectClass: subjectClass || 10,
            board,
            subjectSlug,
            topics,
            preselectContentId: activeItem?.id,
        });
    };

    // Helper to format slot type strings nicely
    const formatSlotLabel = (type: string) => {
        if (!type) return "Notes";
        return type
            .replace(/_/g, " ")
            .toLowerCase()
            .replace(/\b\w/g, (c) => c.toUpperCase());
    };

    const unlockedCartMaterials = contents.filter(
        (c) => !c.isComingSoon && c.exists && (hasPremiumAccess || c.isFree || Boolean(c.hasTopicAccess))
    );

    // Open Cart Modal with pre-selected item
    const handleOpenCartModal = () => {
        if (activeItem && (hasPremiumAccess || activeItem.isFree || Boolean(activeItem.hasTopicAccess))) {
            setSelectedSlotTypes(new Set([activeItem.type]));
        } else if (unlockedCartMaterials.length > 0) {
            setSelectedSlotTypes(new Set([unlockedCartMaterials[0].type]));
        } else {
            setSelectedSlotTypes(new Set());
        }
        setAddSuccess(false);
        setIsCartModalOpen(true);
    };

    // Toggle single item selection
    const toggleSlotSelection = (type: string) => {
        setSelectedSlotTypes((prev) => {
            const next = new Set(prev);
            if (next.has(type)) {
                next.delete(type);
            } else {
                next.add(type);
            }
            return next;
        });
    };

    // Toggle Select All / Clear Selection
    const handleSelectAll = () => {
        if (selectedSlotTypes.size === unlockedCartMaterials.length) {
            setSelectedSlotTypes(new Set());
        } else {
            setSelectedSlotTypes(new Set(unlockedCartMaterials.map((c) => c.type)));
        }
    };

    // Submit selected items to Cart
    const handleAddSelectedToCart = async () => {
        if (!chapterId || selectedSlotTypes.size === 0) return;

        if (!session) {
            toast.error("Please sign in to order printed study booklets.");
            return;
        }

        setIsAdding(true);
        try {
            const items = Array.from(selectedSlotTypes).map((type) => {
                const slotLabel = formatSlotLabel(type);
                return {
                    chapterId,
                    materialType: type,
                    title: `${chapterTitle || "Chapter"} (${slotLabel})`,
                };
            });

            const success = await addToCart(items);
            if (success) {
                setAddSuccess(true);
                toast.success(`Added ${items.length} printed booklet${items.length > 1 ? "s" : ""} to cart!`);
            } else {
                toast.error("Failed to add items to cart. Please try again.");
            }
        } catch (e) {
            console.error("Add to cart error:", e);
            toast.error("An error occurred while adding to cart.");
        } finally {
            setIsAdding(false);
        }
    };

    // Record initial access
    useEffect(() => {
        if (activeItem && canAccessItem && !activeItem.isComingSoon) {
            fetch("/api/progress", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ contentId: activeItem.id, completed: false })
            }).catch(err => console.error("Error recording access:", err));
        }
    }, [activeItem?.id, canAccessItem, activeItem?.isComingSoon]);

    const handlePageChange = (e: { currentPage: number, doc: any }) => {
        const totalPages = e.doc.numPages;
        // Mark as completed if reached the last page (0-indexed)
        if (e.currentPage === totalPages - 1 && !completedItems.has(activeItem.id)) {
            fetch("/api/progress", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ contentId: activeItem.id, completed: true })
            }).then(res => {
                if (res.ok) {
                    setCompletedItems(prev => new Set(prev).add(activeItem.id));
                }
            }).catch(err => console.error("Error marking completion:", err));
        }
    };

    if (!activeItem) return null;

    const displayUrl = activeItem.fileUrl;

    return (
        <div className="flex flex-col gap-6">
            {/* Tabs for switching between Notes, Test Paper, Solutions */}
            <div className="flex flex-wrap gap-2 border-b border-border pb-4">
                {contents.map((item, index) => (
                    <button
                        key={item.id}
                        onClick={() => setActiveIndex(index)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors border flex items-center gap-2 ${activeIndex === index
                            ? "bg-primary text-primary-foreground border-primary shadow-sm"
                            : "bg-card text-foreground/80 hover:bg-accent hover:text-foreground border-border"
                            }`}
                    >
                        <span className="uppercase tracking-wide text-xs font-semibold">{item.type.replace(/_/g, ' ')}</span>
                        {completedItems.has(item.id) && <CheckCircle2 className="w-3.5 h-3.5 text-secondary-foreground" />}
                        {(!hasPremiumAccess && !item.isFree && !item.isComingSoon) && <Lock className="inline-block w-3 h-3 ml-1.5 opacity-70" />}
                    </button>
                ))}
            </div>

            {/* Viewer Section */}
            <div className="card-academic overflow-hidden p-0 border-0 shadow-lg relative rounded-xl">
                <div className="bg-slate-50 border-b border-border p-4 flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10">
                    <div className="flex items-center gap-3">
                        {activeItem.isComingSoon ? (
                            <Clock className="h-5 w-5 text-primary shrink-0" />
                        ) : canAccessItem ? (
                            <FileText className="h-5 w-5 text-primary shrink-0" />
                        ) : (
                            <Lock className="h-5 w-5 text-muted-foreground shrink-0" />
                        )}
                        <h2 className="font-bold text-lg">{activeItem.title}</h2>
                        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap ${
                            activeItem.isComingSoon 
                                ? 'bg-blue-100 text-blue-700' 
                                : canAccessItem 
                                    ? (activeItem.isFree ? 'bg-secondary/10 text-secondary' : 'bg-primary/10 text-primary') 
                                    : 'bg-muted text-muted-foreground'
                        }`}>
                            {activeItem.isComingSoon ? 'Coming Soon' : canAccessItem ? (activeItem.isFree ? 'Free Preview' : 'Unlocked') : 'Premium'}
                        </span>
                    </div>
                </div>

                {activeItem.isComingSoon ? (
                    <div className="w-full py-24 bg-slate-50 relative flex flex-col items-center justify-center border-t border-border/50 text-center px-4">
                        <div className="w-16 h-16 bg-blue-50 border border-blue-200/60 rounded-2xl flex items-center justify-center mb-4 text-primary shadow-xs">
                            <Clock className="w-8 h-8" />
                        </div>
                        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-primary/10 text-primary uppercase tracking-wider mb-2">
                            Coming Soon
                        </span>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">
                            {activeItem.title}
                        </h3>
                        <p className="text-slate-500 max-w-md text-sm leading-relaxed mb-6">
                            The study material for this slot is currently being prepared and reviewed by our educators. It will be available shortly!
                        </p>
                        {chapterId && (
                            <Button
                                size="default"
                                type="button"
                                onClick={handleOpenCartModal}
                                className="font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 hover:border-slate-400 shadow-xs flex items-center justify-center gap-2 transition-colors"
                            >
                                <ShoppingCart className="h-4 w-4 text-emerald-600 fill-emerald-100" /> Add to Cart
                            </Button>
                        )}
                    </div>
                ) : canAccessItem ? (
                    activeItem.exists ? (
                        <div className="flex flex-col">
                            <div className="w-full h-[600px] sm:h-[800px] bg-slate-200 relative border-b border-border overflow-hidden">
                                <DynamicPDFViewer
                                    fileUrl={displayUrl}
                                    onPageChange={handlePageChange}
                                />
                            </div>
                            
                            {/* Actions Bar Below PDF Viewer */}
                            {/* Website: Download on total left, Add to Cart on total right */}
                            {/* Mobile: Download on top, Add to Cart directly below */}
                            <div className="bg-slate-50 p-4 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 border-t border-border/50">
                                <Button
                                    size="default"
                                    className="w-full sm:w-auto font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm flex items-center justify-center"
                                    asChild
                                >
                                    <a href={displayUrl} target="_blank" rel="noopener noreferrer" download>
                                        <Download className="mr-2 h-4 w-4" /> Download PDF
                                    </a>
                                </Button>

                                <Button
                                    size="default"
                                    type="button"
                                    onClick={handleOpenCartModal}
                                    className="w-full sm:w-auto font-semibold bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 hover:border-slate-400 shadow-xs flex items-center justify-center gap-2 transition-colors"
                                >
                                    <ShoppingCart className="h-4 w-4 text-emerald-600 fill-emerald-100" /> Add to Cart
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="w-full py-24 bg-slate-50 relative flex flex-col items-center justify-center border-t border-border/50 text-center px-4">
                            <div className="w-16 h-16 bg-slate-200 rounded-full flex items-center justify-center mb-4 text-slate-400">
                                <FileText className="w-8 h-8 opacity-50" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-2">Document Unavailable</h3>
                            <p className="text-slate-500 max-w-md mb-6">
                                The PDF file for this chapter has not been uploaded to the server yet. Please check back later.
                            </p>
                            {chapterId && (
                                <Button
                                    size="default"
                                    type="button"
                                    onClick={handleOpenCartModal}
                                    className="font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 hover:border-slate-400 shadow-xs flex items-center justify-center gap-2 transition-colors"
                                >
                                    <ShoppingCart className="h-4 w-4 text-emerald-600 fill-emerald-100" /> Add to Cart
                                </Button>
                            )}
                        </div>
                    )
                ) : (
                    <div className="w-full h-[400px] bg-slate-50 relative flex items-center justify-center border-t border-border/50">
                        <div className="absolute inset-0 bg-background/60 backdrop-blur-[3px] z-10 flex flex-col items-center justify-center text-center p-4">
                            <div className="bg-white p-6 rounded-2xl shadow-xl max-w-sm border border-teal-100 relative z-20">
                                <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4 text-amber-600">
                                    <Lock className="w-6 h-6" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 mb-2">Premium Document</h3>
                                <p className="text-sm text-slate-600 mb-4">
                                    This document is locked. Upgrade to premium to view and download this material online.
                                </p>
                                <div className="flex flex-col gap-2.5 w-full">
                                    {chapterId ? (
                                        <Button
                                            type="button"
                                            onClick={handleOpenUnlockModal}
                                            className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold border-0 shadow-lg shadow-orange-500/20"
                                        >
                                            {activeItem?.price !== null && activeItem?.price !== undefined && Number(activeItem.price) > 0
                                                ? `Unlock This Topic (₹${activeItem.price})`
                                                : "Unlock This Topic"}
                                        </Button>
                                    ) : (
                                        <NavButton href="/pricing" className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold border-0 shadow-lg shadow-orange-500/20">
                                            Unlock Full Access
                                        </NavButton>
                                    )}
                                    <NavButton
                                        href={board === "IGCSE" ? "/pricing/igcse" : "/pricing"}
                                        variant="ghost"
                                        size="sm"
                                        className="w-full text-xs text-slate-600 hover:text-slate-900"
                                    >
                                        Or View Full Class &amp; Subject Plans
                                    </NavButton>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Add to Cart Selection Pop-up Modal */}
            <AnimatePresence>
                {isCartModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
                        {/* Dark Backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsCartModalOpen(false)}
                            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
                            aria-hidden="true"
                        />

                        {/* Modal Card */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 12 }}
                            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-10 flex flex-col max-h-[90vh]"
                        >
                            {/* Modal Header */}
                            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between gap-4 bg-slate-50/60">
                                <div className="flex items-start gap-3">
                                    <div className="h-10 w-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shrink-0 mt-0.5">
                                        <Truck className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-lg font-bold text-slate-900 leading-tight">
                                                Order Printed Study Booklets
                                            </h3>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-1">
                                            {subjectClass ? `Class ${subjectClass} ` : ""}{subjectName} • {chapterTitle}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsCartModalOpen(false)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                                    aria-label="Close"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            {/* Modal Body */}
                            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
                                {/* Informational Notice */}
                                <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-100 text-xs text-teal-800 flex items-start gap-2.5">
                                    <Package className="h-4 w-4 shrink-0 text-teal-600 mt-0.5" />
                                    <p className="leading-relaxed">
                                        High-quality spiral-bound physical booklets delivered directly to your doorstep. Choose which materials you want printed for this chapter.
                                    </p>
                                </div>

                                {addSuccess ? (
                                    <div className="py-8 px-4 text-center space-y-4">
                                        <div className="h-16 w-16 bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center text-emerald-600 mx-auto">
                                            <CheckCircle2 className="h-9 w-9" />
                                        </div>
                                        <div className="space-y-1">
                                            <h4 className="text-lg font-bold text-slate-900">
                                                Added to Cart Successfully!
                                            </h4>
                                            <p className="text-sm text-slate-500">
                                                {selectedSlotTypes.size} item{selectedSlotTypes.size > 1 ? "s have" : " has"} been added as individual items to your cart.
                                            </p>
                                        </div>

                                        <div className="pt-4 flex flex-col sm:flex-row gap-2.5 justify-center">
                                            <Button
                                                asChild
                                                className="bg-primary hover:bg-primary/90 text-white font-semibold"
                                            >
                                                <Link href="/cart">
                                                    <ShoppingCart className="h-4 w-4 mr-2" /> View Cart & Checkout
                                                </Link>
                                            </Button>
                                            <Button
                                                variant="outline"
                                                onClick={() => setIsCartModalOpen(false)}
                                                className="border-slate-300"
                                            >
                                                Keep Browsing
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        {/* Select All Toggle */}
                                        <div className="flex items-center justify-between pt-1">
                                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                                Available Materials ({unlockedCartMaterials.length})
                                            </span>
                                            <button
                                                type="button"
                                                onClick={handleSelectAll}
                                                className="text-xs font-semibold text-primary hover:underline"
                                            >
                                                {selectedSlotTypes.size === unlockedCartMaterials.length ? "Deselect All" : "Select All"}
                                            </button>
                                        </div>

                                        {/* Multi-Select List (Unlocked / Free only) */}
                                        <div className="space-y-2.5">
                                            {unlockedCartMaterials.map((item) => {
                                                const isSelected = selectedSlotTypes.has(item.type);
                                                const slotLabel = formatSlotLabel(item.type);
                                                const isDiscounted = hasPremiumAccess || Boolean(item.isPaidUnlocked);
                                                const itemCopyPrice = isDiscounted ? printedUnlockedPrice : printedStandardPrice;
                                                return (
                                                    <div
                                                        key={item.id}
                                                        onClick={() => toggleSlotSelection(item.type)}
                                                        className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                                                            isSelected
                                                                ? "bg-teal-50/50 border-teal-500 shadow-xs"
                                                                : "bg-white border-slate-200 hover:border-slate-300"
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-3 min-w-0">
                                                            {/* Checkbox box */}
                                                            <div
                                                                className={`h-5 w-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                                                                    isSelected
                                                                        ? "bg-teal-600 border-teal-600 text-white"
                                                                        : "border-slate-300 bg-white"
                                                                }`}
                                                            >
                                                                {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                                                            </div>

                                                            <div className="min-w-0">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="font-bold text-sm text-slate-900 truncate">
                                                                        {slotLabel}
                                                                    </span>
                                                                    <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                                                        Printed Copy
                                                                    </span>
                                                                </div>
                                                                <p className="text-xs text-slate-500 truncate mt-0.5">
                                                                    Spiral-bound booklet for {chapterTitle}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="text-right shrink-0">
                                                            <span className="text-sm font-bold text-slate-900 block">
                                                                ₹{itemCopyPrice}
                                                            </span>
                                                            <span className="text-[10px] text-slate-400 block">
                                                                {isDiscounted ? "Unlocked Rate" : "per copy"}
                                                            </span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* Modal Footer (when not success yet) */}
                            {!addSuccess && (() => {
                                const selectedPrintedTotal = contents
                                    .filter((c) => selectedSlotTypes.has(c.type))
                                    .reduce(
                                        (sum, c) =>
                                            sum +
                                            (hasPremiumAccess || Boolean(c.isPaidUnlocked)
                                                ? printedUnlockedPrice
                                                : printedStandardPrice),
                                        0
                                    );
                                return (
                                    <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                                        <div className="text-left">
                                            <div className="text-xs text-slate-500">
                                                {selectedSlotTypes.size} booklet{selectedSlotTypes.size === 1 ? "" : "s"} selected
                                            </div>
                                            <div className="text-base font-bold text-slate-900 flex items-baseline gap-1">
                                                ₹{selectedPrintedTotal}
                                                <span className="text-[10px] text-slate-400 font-normal">+ ₹60 shipping at checkout</span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => setIsCartModalOpen(false)}
                                                className="w-full sm:w-auto text-xs"
                                            >
                                                Cancel
                                            </Button>
                                            <Button
                                                type="button"
                                                onClick={handleAddSelectedToCart}
                                                disabled={selectedSlotTypes.size === 0 || isAdding}
                                                className="w-full sm:w-auto font-semibold bg-slate-900 hover:bg-slate-800 text-white text-xs gap-1.5"
                                            >
                                                {isAdding ? (
                                                    <>
                                                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Adding...
                                                    </>
                                                ) : (
                                                    <>
                                                        <ShoppingCart className="h-3.5 w-3.5" /> Add Selected (₹{selectedPrintedTotal})
                                                    </>
                                                )}
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })()}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
