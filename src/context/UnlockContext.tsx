"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export interface SelectedTopicItem {
    contentId: string;
    chapterId: string;
    chapterTitle: string;
    subjectName: string;
    subjectClass: number;
    board?: string;
    materialType: string;
    materialLabel: string;
    subjectSlug?: string;
    price: number | null;
}

export interface ChapterTopicOption {
    contentId: string;
    title: string;
    type: string;
    label: string;
    exists: boolean;
    isUnlocked: boolean;
    price: number | null;
}

export interface ChapterUnlockModalData {
    chapterId: string;
    chapterTitle: string;
    subjectName: string;
    subjectClass: number;
    board?: string;
    subjectSlug?: string;
    topics: ChapterTopicOption[];
    preselectContentId?: string;
}

interface UnlockContextType {
    selectedTopics: SelectedTopicItem[];
    activeChapterModal: ChapterUnlockModalData | null;
    isSummaryModalOpen: boolean;
    openChapterUnlockModal: (data: ChapterUnlockModalData) => void;
    openSummaryModal: () => void;
    closeModal: () => void;
    addTopics: (items: SelectedTopicItem[]) => void;
    removeTopic: (contentId: string) => void;
    clearSelection: () => void;
    isTopicSelected: (contentId: string) => boolean;
}

const STORAGE_KEY = "itestpapers_unlock_selection";

const UnlockContext = createContext<UnlockContextType | undefined>(undefined);

export function UnlockProvider({ children }: { children: React.ReactNode }) {
    const [selectedTopics, setSelectedTopics] = useState<SelectedTopicItem[]>([]);
    const [activeChapterModal, setActiveChapterModal] = useState<ChapterUnlockModalData | null>(null);
    const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
    const [hydrated, setHydrated] = useState(false);

    // Load persisted selection from localStorage
    useEffect(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    setSelectedTopics(parsed);
                }
            }
        } catch {
            // Ignore malformed storage
        } finally {
            setHydrated(true);
        }
    }, []);

    // Persist selection changes
    useEffect(() => {
        if (!hydrated) return;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedTopics));
        } catch {
            // Ignore storage quota errors
        }
    }, [selectedTopics, hydrated]);

    const openChapterUnlockModal = (data: ChapterUnlockModalData) => {
        setIsSummaryModalOpen(false);
        setActiveChapterModal(data);
    };

    const openSummaryModal = () => {
        setActiveChapterModal(null);
        setIsSummaryModalOpen(true);
    };

    const closeModal = () => {
        setActiveChapterModal(null);
        setIsSummaryModalOpen(false);
    };

    const addTopics = (items: SelectedTopicItem[]) => {
        if (!items || items.length === 0) return;
        setSelectedTopics((prev) => {
            const map = new Map(prev.map((item) => [item.contentId, item]));
            for (const item of items) {
                map.set(item.contentId, item);
            }
            return Array.from(map.values());
        });
    };

    const removeTopic = (contentId: string) => {
        setSelectedTopics((prev) => prev.filter((item) => item.contentId !== contentId));
    };

    const clearSelection = () => {
        setSelectedTopics([]);
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch {
            // Ignore
        }
    };

    const isTopicSelected = (contentId: string) => {
        return selectedTopics.some((item) => item.contentId === contentId);
    };

    return (
        <UnlockContext.Provider
            value={{
                selectedTopics,
                activeChapterModal,
                isSummaryModalOpen,
                openChapterUnlockModal,
                openSummaryModal,
                closeModal,
                addTopics,
                removeTopic,
                clearSelection,
                isTopicSelected,
            }}
        >
            {children}
        </UnlockContext.Provider>
    );
}

export function useUnlock() {
    const context = useContext(UnlockContext);
    if (!context) {
        throw new Error("useUnlock must be used within an UnlockProvider");
    }
    return context;
}
