import { prisma } from "@/lib/db";
import {
    DEFAULT_SOCIAL_LINKS,
    normalizeSocialUrl,
    type SocialLinks,
} from "@/lib/social-config";

export { DEFAULT_SOCIAL_LINKS, normalizeSocialUrl, type SocialLinks };

let socialTableEnsured = false;

async function ensureSocialTable() {
    if (socialTableEnsured) return;
    await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "SocialSettings" (
            id TEXT PRIMARY KEY,
            whatsapp TEXT NOT NULL DEFAULT '',
            instagram TEXT NOT NULL DEFAULT '',
            youtube TEXT NOT NULL DEFAULT '',
            x TEXT NOT NULL DEFAULT '',
            facebook TEXT NOT NULL DEFAULT '',
            linkedin TEXT NOT NULL DEFAULT '',
            telegram TEXT NOT NULL DEFAULT '',
            "whatsappChatNumber" TEXT NOT NULL DEFAULT '',
            "whatsappChatMessage" TEXT NOT NULL DEFAULT '',
            "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
        )
    `);
    await prisma.$executeRawUnsafe(`
        ALTER TABLE "SocialSettings"
        ADD COLUMN IF NOT EXISTS "whatsappChatNumber" TEXT NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS "whatsappChatMessage" TEXT NOT NULL DEFAULT ''
    `);
    socialTableEnsured = true;
}

/**
 * Fetch configured social media links and floating WhatsApp settings from Neon PostgreSQL.
 * Falls back to empty defaults if table is missing or unreachable.
 */
export async function getSocialLinks(): Promise<SocialLinks> {
    try {
        const rows = await prisma.$queryRawUnsafe<Array<SocialLinks>>(
            'SELECT whatsapp, instagram, youtube, x, facebook, linkedin, telegram, "whatsappChatNumber", "whatsappChatMessage" FROM "SocialSettings" WHERE id = \'current\' LIMIT 1'
        );

        if (rows.length > 0) {
            return {
                whatsapp: rows[0].whatsapp || "",
                instagram: rows[0].instagram || "",
                youtube: rows[0].youtube || "",
                x: rows[0].x || "",
                facebook: rows[0].facebook || "",
                linkedin: rows[0].linkedin || "",
                telegram: rows[0].telegram || "",
                whatsappChatNumber: rows[0].whatsappChatNumber || "",
                whatsappChatMessage: rows[0].whatsappChatMessage || "",
            };
        }
    } catch {
        // Table or new columns may not exist yet on first run — migrate once and retry
        try {
            await ensureSocialTable();
            const rows = await prisma.$queryRawUnsafe<Array<SocialLinks>>(
                'SELECT whatsapp, instagram, youtube, x, facebook, linkedin, telegram, "whatsappChatNumber", "whatsappChatMessage" FROM "SocialSettings" WHERE id = \'current\' LIMIT 1'
            );
            if (rows.length > 0) {
                return {
                    whatsapp: rows[0].whatsapp || "",
                    instagram: rows[0].instagram || "",
                    youtube: rows[0].youtube || "",
                    x: rows[0].x || "",
                    facebook: rows[0].facebook || "",
                    linkedin: rows[0].linkedin || "",
                    telegram: rows[0].telegram || "",
                    whatsappChatNumber: rows[0].whatsappChatNumber || "",
                    whatsappChatMessage: rows[0].whatsappChatMessage || "",
                };
            }
        } catch (e) {
            console.error("Failed to fetch or initialize social links:", e);
        }
    }

    return { ...DEFAULT_SOCIAL_LINKS };
}

export async function saveSocialLinks(links: Partial<SocialLinks>): Promise<SocialLinks> {
    await ensureSocialTable();

    const sanitized: SocialLinks = {
        whatsapp: normalizeSocialUrl("whatsapp", links.whatsapp ?? ""),
        instagram: normalizeSocialUrl("instagram", links.instagram ?? ""),
        youtube: normalizeSocialUrl("youtube", links.youtube ?? ""),
        x: normalizeSocialUrl("x", links.x ?? ""),
        facebook: normalizeSocialUrl("facebook", links.facebook ?? ""),
        linkedin: normalizeSocialUrl("linkedin", links.linkedin ?? ""),
        telegram: normalizeSocialUrl("telegram", links.telegram ?? ""),
        whatsappChatNumber: normalizeSocialUrl("whatsappChatNumber", links.whatsappChatNumber ?? ""),
        whatsappChatMessage: normalizeSocialUrl("whatsappChatMessage", links.whatsappChatMessage ?? ""),
    };

    await prisma.$executeRawUnsafe(
        `INSERT INTO "SocialSettings" (id, whatsapp, instagram, youtube, x, facebook, linkedin, telegram, "whatsappChatNumber", "whatsappChatMessage", "updatedAt")
         VALUES ('current', $1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
         ON CONFLICT (id) DO UPDATE SET
            whatsapp = EXCLUDED.whatsapp,
            instagram = EXCLUDED.instagram,
            youtube = EXCLUDED.youtube,
            x = EXCLUDED.x,
            facebook = EXCLUDED.facebook,
            linkedin = EXCLUDED.linkedin,
            telegram = EXCLUDED.telegram,
            "whatsappChatNumber" = EXCLUDED."whatsappChatNumber",
            "whatsappChatMessage" = EXCLUDED."whatsappChatMessage",
            "updatedAt" = NOW()`,
        sanitized.whatsapp,
        sanitized.instagram,
        sanitized.youtube,
        sanitized.x,
        sanitized.facebook,
        sanitized.linkedin,
        sanitized.telegram,
        sanitized.whatsappChatNumber,
        sanitized.whatsappChatMessage
    );

    return sanitized;
}
