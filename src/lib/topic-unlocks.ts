import { prisma } from "@/lib/db";

let tablesEnsured = false;

export async function ensureTopicUnlockTables() {
    if (tablesEnsured) return;
    await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "user_topic_unlocks" (
            id TEXT PRIMARY KEY,
            "userId" TEXT NOT NULL,
            "contentId" TEXT NOT NULL,
            "chapterId" TEXT NOT NULL,
            "paymentId" TEXT,
            "startsAt" TIMESTAMP NOT NULL DEFAULT NOW(),
            "endsAt" TIMESTAMP NOT NULL,
            "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
            UNIQUE ("userId", "contentId")
        )
    `);
    await prisma.$executeRawUnsafe(`
        ALTER TABLE "Payment"
        ADD COLUMN IF NOT EXISTS "topicIds" TEXT[] DEFAULT ARRAY[]::TEXT[]
    `);
    tablesEnsured = true;
}

/**
 * Returns a Set of Content IDs currently unlocked for the given user.
 */
export async function getUserUnlockedContentIds(userId?: string | null): Promise<Set<string>> {
    if (!userId) return new Set();

    try {
        const rows = await prisma.$queryRawUnsafe<Array<{ contentId: string }>>(
            'SELECT "contentId" FROM "user_topic_unlocks" WHERE "userId" = $1 AND "endsAt" > NOW()',
            userId
        );
        return new Set(rows.map((r) => r.contentId));
    } catch {
        try {
            await ensureTopicUnlockTables();
        } catch (e) {
            console.error("Failed to initialize user_topic_unlocks:", e);
        }
        return new Set();
    }
}

/**
 * Grants 1-year access to the specified Content IDs for a user.
 */
export async function grantTopicUnlocks(
    userId: string,
    contentIds: string[],
    paymentId: string
): Promise<void> {
    if (!userId || contentIds.length === 0) return;

    await ensureTopicUnlockTables();

    const contents = await prisma.content.findMany({
        where: { id: { in: contentIds } },
        select: { id: true, chapterId: true },
    });

    const startsAt = new Date();
    const endsAt = new Date(startsAt);
    endsAt.setFullYear(endsAt.getFullYear() + 1);

    for (const content of contents) {
        const id = `tu_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
        await prisma.$executeRawUnsafe(
            `INSERT INTO "user_topic_unlocks" (id, "userId", "contentId", "chapterId", "paymentId", "startsAt", "endsAt", "createdAt")
             VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
             ON CONFLICT ("userId", "contentId") DO UPDATE SET
                "paymentId" = EXCLUDED."paymentId",
                "endsAt" = GREATEST("user_topic_unlocks"."endsAt", EXCLUDED."endsAt")`,
            id,
            userId,
            content.id,
            content.chapterId,
            paymentId,
            startsAt,
            endsAt
        );
    }
}
