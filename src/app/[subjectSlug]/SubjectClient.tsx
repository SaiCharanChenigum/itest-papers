"use client";

import Link from "next/link";
import { Lock, Eye, ArrowRight, Mail } from "lucide-react";
import { NavButton } from "@/components/ui/NavButton";
import { useUnlock } from "@/context/UnlockContext";

interface SubjectClientProps {
    subject: any;
    hasAccess: boolean;
    subjectSlug: string;
    board?: string;
    unlockedContentIds?: string[];
}

const formatSlotLabel = (type: string) => {
    if (!type) return "Notes";
    return type
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase());
};

export default function SubjectClient({
    subject,
    hasAccess,
    subjectSlug,
    board = "ICSE",
    unlockedContentIds = [],
}: SubjectClientProps) {
    const { openChapterUnlockModal } = useUnlock();
    const unlockedSet = new Set(unlockedContentIds);

    const handleOpenUnlock = (ch: any) => {
        const topics = (ch.contents || []).map((c: any) => ({
            contentId: c.id,
            title: c.title,
            type: c.type,
            label: formatSlotLabel(c.type),
            exists: true,
            isUnlocked: hasAccess || Boolean(c.isFree) || unlockedSet.has(c.id),
            price: c.price !== null && c.price !== undefined ? Number(c.price) : null,
        }));

        openChapterUnlockModal({
            chapterId: ch.id,
            chapterTitle: ch.title,
            subjectName: subject.name,
            subjectClass: subject.class,
            board,
            subjectSlug,
            topics,
        });
    };

    return (
        <div className="w-full space-y-6">
            {/* Chapters Table (Responsive: No Horizontal Scroll on Mobile) */}
            <div className="w-full rounded-2xl border border-border/80 bg-card overflow-hidden shadow-2xs">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="border-b border-border bg-muted/40 text-left">
                            <th className="py-3.5 px-4 sm:px-6 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                Chapter
                            </th>
                            <th className="py-3.5 px-4 sm:px-6 text-xs font-bold uppercase tracking-wider text-muted-foreground text-right w-28 sm:w-44">
                                Action
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                        {subject.chapters.map((ch: any) => {
                            const hasFreeTopic = (ch.contents || []).some((c: any) => Boolean(c.isFree));
                            const hasTopicUnlock = (ch.contents || []).some((c: any) => unlockedSet.has(c.id));
                            const unlocked = hasFreeTopic || hasAccess;
                            const canViewSomething = unlocked || hasTopicUnlock;

                            return (
                                <tr
                                    key={ch.id}
                                    className="hover:bg-muted/30 transition-colors"
                                >
                                    <td className="py-3.5 sm:py-4 px-4 sm:px-6 align-middle">
                                        <Link
                                            href={`/${subjectSlug}/${ch.id}`}
                                            className="font-semibold text-sm sm:text-base text-foreground hover:text-primary transition-colors block break-words"
                                        >
                                            {ch.title}
                                        </Link>
                                    </td>
                                    <td className="py-3.5 sm:py-4 px-4 sm:px-6 text-right align-middle whitespace-nowrap">
                                        {canViewSomething ? (
                                            <div className="inline-flex items-center gap-1.5">
                                                <Link
                                                    href={`/${subjectSlug}/${ch.id}`}
                                                    className="w-24 h-9 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 shadow-2xs hover:border-slate-300"
                                                >
                                                    <Eye className="h-3.5 w-3.5 text-slate-600" />
                                                    <span>View</span>
                                                </Link>
                                            </div>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => handleOpenUnlock(ch)}
                                                className="w-24 h-9 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all bg-slate-100 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-800 text-slate-700 border border-slate-200 shadow-2xs cursor-pointer"
                                            >
                                                <Lock className="h-3.5 w-3.5 text-amber-600" />
                                                <span>Unlock</span>
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Upgrade CTA — only show if user doesn't have access */}
            {!hasAccess && (
                <div className="mt-8 card-academic bg-accent/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div>
                        <h3 className="font-bold mb-1">Unlock All Chapters</h3>
                        <p className="text-sm text-muted-foreground">Get full access to notes, test papers, or pick individual topics to unlock.</p>
                    </div>
                    <NavButton href={board === "IGCSE" ? "/pricing/igcse" : "/pricing"}>
                        Upgrade Now <ArrowRight className="ml-1.5 h-4 w-4" />
                    </NavButton>
                </div>
            )}

            {/* Solutions Inquiry Notice */}
            <div className="mt-8 rounded-2xl bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-slate-50 border border-blue-100 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
                <div className="flex items-start gap-3.5">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 mt-0.5">
                        <Mail className="h-5 w-5" />
                    </div>
                    <div>
                        <h4 className="font-bold text-foreground text-sm sm:text-base">Looking for Test Paper Solutions?</h4>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                            For complete step-by-step solutions and answer keys, please reach out to us at{" "}
                            <a
                                href="mailto:itestpapers@gmail.com"
                                className="font-semibold text-primary hover:underline"
                            >
                                itestpapers@gmail.com
                            </a>
                        </p>
                    </div>
                </div>
                <div className="w-full sm:w-auto flex justify-center sm:justify-end shrink-0 pt-1 sm:pt-0">
                    <a
                        href="mailto:itestpapers@gmail.com?subject=Request%20for%20Solutions%20-%20ICSE"
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-border hover:border-primary/40 text-foreground font-semibold text-xs sm:text-sm shadow-xs hover:bg-accent transition-colors"
                    >
                        <Mail className="h-4 w-4 text-primary" /> Email for Solutions
                    </a>
                </div>
            </div>
        </div>
    );
}
