"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
    Lock,
    Unlock,
    Check,
    X,
    Plus,
    FileText,
    Trash2,
    ArrowRight,
    CheckCircle2,
    AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useUnlock, type SelectedTopicItem } from "@/context/UnlockContext";

function hasValidPrice(price: number | null | undefined): price is number {
    return typeof price === "number" && !isNaN(price) && price > 0;
}

export default function UnlockModal() {
    const router = useRouter();
    const {
        selectedTopics,
        activeChapterModal,
        isSummaryModalOpen,
        closeModal,
        addTopics,
        removeTopic,
        clearSelection,
    } = useUnlock();

    const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());

    // Initialize checkboxes whenever chapter modal opens
    useEffect(() => {
        if (!activeChapterModal) return;

        const existingInSelection = new Set(selectedTopics.map((t) => t.contentId));
        const availableTopics = activeChapterModal.topics.filter(
            (t) => t.exists && !t.isUnlocked && hasValidPrice(t.price)
        );

        const initial = new Set<string>();
        for (const t of availableTopics) {
            if (existingInSelection.has(t.contentId)) {
                initial.add(t.contentId);
            }
        }
        if (
            activeChapterModal.preselectContentId &&
            availableTopics.some((t) => t.contentId === activeChapterModal.preselectContentId)
        ) {
            initial.add(activeChapterModal.preselectContentId);
        } else if (initial.size === 0 && availableTopics.length > 0) {
            initial.add(availableTopics[0].contentId);
        }

        setCheckedIds(initial);
    }, [activeChapterModal]);

    const isOpen = Boolean(activeChapterModal || isSummaryModalOpen);
    if (!isOpen) return null;

    const getCheckedItemsFromChapter = (): SelectedTopicItem[] => {
        if (!activeChapterModal) return [];
        return activeChapterModal.topics
            .filter((t) => checkedIds.has(t.contentId) && t.exists && !t.isUnlocked && hasValidPrice(t.price))
            .map((t) => ({
                contentId: t.contentId,
                chapterId: activeChapterModal.chapterId,
                chapterTitle: activeChapterModal.chapterTitle,
                subjectName: activeChapterModal.subjectName,
                subjectClass: activeChapterModal.subjectClass,
                board: activeChapterModal.board || "ICSE",
                materialType: t.type,
                materialLabel: t.label,
                subjectSlug: activeChapterModal.subjectSlug,
                price: t.price,
            }));
    };

    const mergeCheckedIntoGlobalSelection = (): SelectedTopicItem[] => {
        if (!activeChapterModal) return selectedTopics;
        const checkedItems = getCheckedItemsFromChapter();
        const currentChapterTopicIds = new Set(activeChapterModal.topics.map((t) => t.contentId));

        const fromOtherChapters = selectedTopics.filter(
            (item) => !currentChapterTopicIds.has(item.contentId)
        );
        const merged = [...fromOtherChapters, ...checkedItems];

        for (const t of activeChapterModal.topics) {
            if (!checkedIds.has(t.contentId) && selectedTopics.some((s) => s.contentId === t.contentId)) {
                removeTopic(t.contentId);
            }
        }
        if (checkedItems.length > 0) {
            addTopics(checkedItems);
        }

        return merged;
    };

    const handleAddAnotherChapter = () => {
        if (activeChapterModal) {
            mergeCheckedIntoGlobalSelection();
        }
        closeModal();
    };

    const handleProceedToUnlock = () => {
        const finalItems = activeChapterModal
            ? mergeCheckedIntoGlobalSelection()
            : selectedTopics;

        if (finalItems.length === 0) {
            toast.error("Please select at least one topic with a valid price.");
            return;
        }
        if (finalItems.some((item) => !hasValidPrice(item.price))) {
            toast.error("Price not found for one or more selected topics.");
            return;
        }
        closeModal();
        router.push("/pricing?mode=custom");
    };

    const handleTopicClick = (topic: {
        contentId: string;
        exists: boolean;
        isUnlocked: boolean;
        price: number | null;
    }) => {
        if (topic.isUnlocked || !topic.exists) return;

        if (!hasValidPrice(topic.price)) {
            toast.error("Price not found for this topic. Please contact support.");
            return;
        }

        setCheckedIds((prev) => {
            const next = new Set(prev);
            if (next.has(topic.contentId)) {
                next.delete(topic.contentId);
            } else {
                next.add(topic.contentId);
            }
            return next;
        });
    };

    const selectableTopics = activeChapterModal
        ? activeChapterModal.topics.filter((t) => t.exists && !t.isUnlocked && hasValidPrice(t.price))
        : [];

    const { previewTotalCount, previewTotalPrice } = activeChapterModal
        ? (() => {
              const currentIds = new Set(activeChapterModal.topics.map((t) => t.contentId));
              const otherItems = selectedTopics.filter((s) => !currentIds.has(s.contentId));
              const checkedItems = getCheckedItemsFromChapter();
              const all = [...otherItems, ...checkedItems];
              return {
                  previewTotalCount: all.length,
                  previewTotalPrice: all.reduce((sum, i) => sum + (i.price || 0), 0),
              };
          })()
        : {
              previewTotalCount: selectedTopics.length,
              previewTotalPrice: selectedTopics.reduce((sum, i) => sum + (i.price || 0), 0),
          };

    const handleToggleSelectAll = () => {
        if (checkedIds.size === selectableTopics.length) {
            setCheckedIds(new Set());
        } else {
            setCheckedIds(new Set(selectableTopics.map((t) => t.contentId)));
        }
    };

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 12 }}
                    transition={{ duration: 0.2 }}
                    className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
                >
                    {/* Header */}
                    <div className="p-5 border-b border-slate-100 flex items-start justify-between gap-4 bg-slate-50/70">
                        <div>
                            <div className="flex items-center gap-2 text-amber-600 font-semibold text-xs uppercase tracking-wider mb-1">
                                <Lock className="h-3.5 w-3.5" />
                                {activeChapterModal ? "Select Topics to Unlock" : "Your Selected Topics"}
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 leading-tight">
                                {activeChapterModal
                                    ? activeChapterModal.chapterTitle
                                    : `${selectedTopics.length} Topic${selectedTopics.length === 1 ? "" : "s"} Ready to Unlock`}
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                                {activeChapterModal
                                    ? `${activeChapterModal.board || "ICSE"} Class ${activeChapterModal.subjectClass} ${activeChapterModal.subjectName} · 1-year online access`
                                    : "Review your selected PDFs across chapters"}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={closeModal}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 transition-colors"
                            aria-label="Close"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Body */}
                    <div className="p-5 overflow-y-auto flex-1 space-y-3">
                        {activeChapterModal ? (
                            <>
                                {selectableTopics.length > 0 && (
                                    <div className="flex items-center justify-between text-xs pb-1">
                                        <span className="text-slate-500 font-medium">
                                            Choose individual PDFs in this chapter:
                                        </span>
                                        <button
                                            type="button"
                                            onClick={handleToggleSelectAll}
                                            className="font-semibold text-primary hover:underline"
                                        >
                                            {checkedIds.size === selectableTopics.length
                                                ? "Deselect All"
                                                : "Select All"}
                                        </button>
                                    </div>
                                )}

                                {activeChapterModal.topics.length === 0 ? (
                                    <div className="py-10 text-center text-sm text-slate-500">
                                        No PDFs have been uploaded for this chapter yet.
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        {activeChapterModal.topics.map((topic) => {
                                            const isChecked = checkedIds.has(topic.contentId);
                                            const missingPrice = !topic.isUnlocked && topic.exists && !hasValidPrice(topic.price);
                                            const disabled = !topic.exists || topic.isUnlocked;

                                            return (
                                                <div
                                                    key={topic.contentId}
                                                    onClick={() => handleTopicClick(topic)}
                                                    className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                                                        disabled
                                                            ? "border-slate-100 bg-slate-50/70 opacity-75 cursor-not-allowed"
                                                            : missingPrice
                                                                ? "border-red-200 bg-red-50/40 cursor-pointer"
                                                                : isChecked
                                                                    ? "border-amber-200/70 bg-amber-50 cursor-pointer shadow-2xs"
                                                                    : "border-slate-200 hover:border-slate-300 bg-white cursor-pointer"
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        {topic.isUnlocked ? (
                                                            <div className="w-5 h-5 rounded-md bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                            </div>
                                                        ) : missingPrice ? (
                                                            <div className="w-5 h-5 rounded-md bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                                                                <AlertCircle className="h-3.5 w-3.5" />
                                                            </div>
                                                        ) : (
                                                            <div
                                                                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                                                    disabled
                                                                        ? "border-slate-200 bg-slate-100"
                                                                        : isChecked
                                                                            ? "bg-amber-500 border-amber-500 text-white"
                                                                            : "border-slate-300 bg-white"
                                                                }`}
                                                            >
                                                                {isChecked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                                                            </div>
                                                        )}

                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-2">
                                                                <span className="font-bold text-sm text-slate-900 truncate">
                                                                    {topic.label}
                                                                </span>
                                                                {topic.isUnlocked ? (
                                                                    <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                                                                        Unlocked
                                                                    </span>
                                                                ) : !topic.exists ? (
                                                                    <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-full bg-slate-200 text-slate-600">
                                                                        Coming Soon
                                                                    </span>
                                                                ) : missingPrice ? (
                                                                    <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-700">
                                                                        Price not found
                                                                    </span>
                                                                ) : (
                                                                    <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                                                        PDF
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs text-slate-500 truncate mt-0.5">
                                                                {topic.title}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    {!topic.isUnlocked && topic.exists && (
                                                        <div className="text-right shrink-0">
                                                            {hasValidPrice(topic.price) ? (
                                                                <>
                                                                    <span className="text-sm font-bold text-slate-900 block">
                                                                        ₹{topic.price}
                                                                    </span>
                                                                    <span className="text-[10px] text-slate-400">1 year</span>
                                                                </>
                                                            ) : (
                                                                <span className="text-xs font-semibold text-red-600">
                                                                    Unavailable
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </>
                        ) : (
                            /* Summary Modal Mode */
                            <div className="space-y-2.5">
                                {selectedTopics.length === 0 ? (
                                    <div className="py-10 text-center text-sm text-slate-500">
                                        No topics selected yet. Browse any subject and click Unlock to add topics.
                                    </div>
                                ) : (
                                    <>
                                        <div className="flex justify-end">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    clearSelection();
                                                    closeModal();
                                                }}
                                                className="text-xs text-slate-400 hover:text-red-600 font-medium"
                                            >
                                                Clear All
                                            </button>
                                        </div>
                                        {selectedTopics.map((item) => (
                                            <div
                                                key={item.contentId}
                                                className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3"
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                                                        <FileText className="w-4 h-4" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-bold text-slate-900 truncate">
                                                            {item.chapterTitle} — {item.materialLabel}
                                                        </p>
                                                        <p className="text-xs text-slate-500 truncate">
                                                            {item.board || "ICSE"} Class {item.subjectClass} {item.subjectName}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2 shrink-0">
                                                    <span className="text-sm font-bold text-slate-900">
                                                        {hasValidPrice(item.price) ? `₹${item.price}` : "N/A"}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeTopic(item.contentId)}
                                                        className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                                        aria-label={`Remove ${item.materialLabel}`}
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <span className="text-xs text-slate-500 block">
                                    {previewTotalCount} topic{previewTotalCount === 1 ? "" : "s"} selected
                                </span>
                                <span className="text-lg font-extrabold text-slate-900">
                                    Total: ₹{previewTotalPrice}
                                </span>
                            </div>
                            <span className="text-[11px] text-slate-500 bg-white border border-slate-200 px-2.5 py-1 rounded-full">
                                1-Year Online Access
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleAddAnotherChapter}
                                className="w-full gap-1.5 font-semibold border-slate-300 text-slate-800 hover:bg-slate-100"
                            >
                                <Plus className="h-4 w-4" /> Select &amp; Add More
                            </Button>
                            <Button
                                type="button"
                                onClick={handleProceedToUnlock}
                                disabled={previewTotalCount === 0}
                                className="w-full gap-1.5 font-bold bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white border-0 shadow-md"
                            >
                                <Unlock className="h-4 w-4" /> Unlock (₹{previewTotalPrice})
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
