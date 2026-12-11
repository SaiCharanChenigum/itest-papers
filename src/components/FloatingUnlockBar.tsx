"use client";

import { usePathname } from "next/navigation";
import { Lock, ChevronUp } from "lucide-react";
import { useUnlock } from "@/context/UnlockContext";

export default function FloatingUnlockBar() {
    const pathname = usePathname();
    const { selectedTopics, openSummaryModal } = useUnlock();

    const isHiddenRoute =
        pathname?.startsWith("/admin") ||
        pathname?.startsWith("/pricing");

    if (isHiddenRoute || selectedTopics.length === 0) {
        return null;
    }

    const total = selectedTopics.reduce((sum, item) => sum + (item.price || 0), 0);

    return (
        <button
            type="button"
            onClick={openSummaryModal}
            className="fixed bottom-5 left-5 z-40 flex items-center gap-2.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-xl shadow-orange-950/20 px-4 py-3 font-bold text-sm transition-all duration-200 hover:scale-105"
        >
            <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <Lock className="w-3.5 h-3.5" />
            </span>
            <span>
                Unlock ({selectedTopics.length}) · ₹{total}
            </span>
            <ChevronUp className="w-4 h-4 opacity-90" />
        </button>
    );
}
