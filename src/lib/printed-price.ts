import { prisma } from "@/lib/db";
import type { PricingRates } from "@/lib/pricing-config";

export interface PrintedCopyEligibility {
    hasCombo: boolean;
    hasIgcseFull: boolean;
    unlockedClasses: Set<number>;
    unlockedSubjectIds: Set<string>;
    unlockedChapterMaterialKeys: Set<string>; // "${chapterId}:${materialType}"
}

export async function getPrintedCopyEligibility(
    userId?: string | null
): Promise<PrintedCopyEligibility> {
    const eligibility: PrintedCopyEligibility = {
        hasCombo: false,
        hasIgcseFull: false,
        unlockedClasses: new Set(),
        unlockedSubjectIds: new Set(),
        unlockedChapterMaterialKeys: new Set(),
    };

    if (!userId) return eligibility;

    const subs = await prisma.subscription.findMany({
        where: {
            userId,
            isActive: true,
            endsAt: { gt: new Date() },
            planType: { not: "TOPIC" },
        },
        select: {
            planType: true,
            class: true,
            subjectId: true,
        },
    });

    for (const sub of subs) {
        if (sub.planType === "FULL_ACCESS") {
            if (sub.class === null) eligibility.hasCombo = true;
            else eligibility.unlockedClasses.add(sub.class);
        } else if (sub.planType === "IGCSE_FULL") {
            eligibility.hasIgcseFull = true;
        } else if (sub.subjectId) {
            eligibility.unlockedSubjectIds.add(sub.subjectId);
        }
    }

    try {
        const topicRows = await prisma.$queryRawUnsafe<
            Array<{ chapterId: string; type: string }>
        >(
            `SELECT utu."chapterId", c.type
             FROM "user_topic_unlocks" utu
             JOIN "Content" c ON utu."contentId" = c.id
             WHERE utu."userId" = $1 AND utu."endsAt" > NOW()`,
            userId
        );

        for (const row of topicRows) {
            eligibility.unlockedChapterMaterialKeys.add(`${row.chapterId}:${row.type}`);
        }
    } catch {
        // Table may not exist yet
    }

    return eligibility;
}

export function resolvePrintedCopyPrice(params: {
    eligibility: PrintedCopyEligibility;
    rates: PricingRates;
    chapterId: string;
    materialType: string;
    subjectId: string;
    subjectClass: number;
    board?: string | null;
}): { price: number; isDiscounted: boolean } {
    const { eligibility, rates, chapterId, materialType, subjectId, subjectClass, board } = params;
    const normalizedBoard = (board || "ICSE").toUpperCase();

    const hasSubjectOrClassSub =
        eligibility.hasCombo ||
        (normalizedBoard === "IGCSE" && eligibility.hasIgcseFull) ||
        (normalizedBoard !== "IGCSE" && eligibility.unlockedClasses.has(subjectClass)) ||
        eligibility.unlockedSubjectIds.has(subjectId);

    const hasTopicUnlock = eligibility.unlockedChapterMaterialKeys.has(
        `${chapterId}:${materialType || "NOTES"}`
    );

    if (hasSubjectOrClassSub || hasTopicUnlock) {
        return {
            price: Number(rates.PRINTED_COPY_UNLOCKED),
            isDiscounted: true,
        };
    }

    return {
        price: Number(rates.PRINTED_COPY_STANDARD),
        isDiscounted: false,
    };
}
