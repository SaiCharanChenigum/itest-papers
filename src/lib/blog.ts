import { prisma } from "@/lib/db";

export interface BlogPostRecord {
    id: string;
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    coverImage: string | null;
    coverPublicId: string | null;
    category: string;
    authorName: string;
    isPublished: boolean;
    createdAt: string;
    updatedAt: string;
}

let blogTableEnsured = false;

export async function ensureBlogTable() {
    if (blogTableEnsured) return;
    await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "BlogPost" (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            slug TEXT NOT NULL UNIQUE,
            excerpt TEXT NOT NULL,
            content TEXT NOT NULL,
            "coverImage" TEXT,
            "coverPublicId" TEXT,
            category TEXT NOT NULL DEFAULT 'Study Tips',
            "authorName" TEXT NOT NULL DEFAULT 'iTestPapers Team',
            "isPublished" BOOLEAN NOT NULL DEFAULT true,
            "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
            "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
        )
    `);
    await prisma.$executeRawUnsafe(`
        ALTER TABLE "BlogPost"
        ADD COLUMN IF NOT EXISTS "coverPublicId" TEXT
    `);
    blogTableEnsured = true;
}

export function slugifyTitle(title: string): string {
    const base = (title || "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
    return base || `post-${Date.now()}`;
}

function mapRow(row: any): BlogPostRecord {
    return {
        id: row.id,
        title: row.title,
        slug: row.slug,
        excerpt: row.excerpt,
        content: row.content,
        coverImage: row.coverImage || null,
        coverPublicId: row.coverPublicId || null,
        category: row.category || "Study Tips",
        authorName: row.authorName || "iTestPapers Team",
        isPublished: Boolean(row.isPublished),
        createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : new Date().toISOString(),
        updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : new Date().toISOString(),
    };
}

export async function getAllBlogPosts(options?: { publishedOnly?: boolean }): Promise<BlogPostRecord[]> {
    try {
        await ensureBlogTable();
        const whereClause = options?.publishedOnly ? 'WHERE "isPublished" = true' : "";
        const rows = await prisma.$queryRawUnsafe<any[]>(
            `SELECT id, title, slug, excerpt, content, "coverImage", "coverPublicId", category, "authorName", "isPublished", "createdAt", "updatedAt"
             FROM "BlogPost"
             ${whereClause}
             ORDER BY "createdAt" DESC`
        );
        return rows.map(mapRow);
    } catch (e) {
        console.error("Failed to fetch blog posts:", e);
        return [];
    }
}

export async function getBlogPostBySlug(slug: string, options?: { publishedOnly?: boolean }): Promise<BlogPostRecord | null> {
    try {
        await ensureBlogTable();
        const pubClause = options?.publishedOnly ? 'AND "isPublished" = true' : "";
        const rows = await prisma.$queryRawUnsafe<any[]>(
            `SELECT id, title, slug, excerpt, content, "coverImage", "coverPublicId", category, "authorName", "isPublished", "createdAt", "updatedAt"
             FROM "BlogPost"
             WHERE slug = $1 ${pubClause}
             LIMIT 1`,
            slug
        );
        return rows.length > 0 ? mapRow(rows[0]) : null;
    } catch (e) {
        console.error("Failed to fetch blog post by slug:", e);
        return null;
    }
}

export async function getBlogPostById(id: string): Promise<BlogPostRecord | null> {
    try {
        await ensureBlogTable();
        const rows = await prisma.$queryRawUnsafe<any[]>(
            `SELECT id, title, slug, excerpt, content, "coverImage", "coverPublicId", category, "authorName", "isPublished", "createdAt", "updatedAt"
             FROM "BlogPost"
             WHERE id = $1
             LIMIT 1`,
            id
        );
        return rows.length > 0 ? mapRow(rows[0]) : null;
    } catch (e) {
        console.error("Failed to fetch blog post by id:", e);
        return null;
    }
}

async function resolveUniqueSlug(baseSlug: string, excludeId?: string): Promise<string> {
    let candidate = baseSlug;
    let counter = 1;
    while (true) {
        const rows = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
            excludeId
                ? 'SELECT id FROM "BlogPost" WHERE slug = $1 AND id <> $2 LIMIT 1'
                : 'SELECT id FROM "BlogPost" WHERE slug = $1 LIMIT 1',
            ...(excludeId ? [candidate, excludeId] : [candidate])
        );
        if (rows.length === 0) return candidate;
        counter += 1;
        candidate = `${baseSlug}-${counter}`;
    }
}

export async function createBlogPost(input: {
    title: string;
    slug?: string;
    excerpt: string;
    content: string;
    coverImage?: string | null;
    coverPublicId?: string | null;
    category?: string;
    authorName?: string;
    isPublished?: boolean;
}): Promise<BlogPostRecord> {
    await ensureBlogTable();
    const id = `blog_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const baseSlug = slugifyTitle(input.slug || input.title);
    const uniqueSlug = await resolveUniqueSlug(baseSlug);

    const rows = await prisma.$queryRawUnsafe<any[]>(
        `INSERT INTO "BlogPost" (id, title, slug, excerpt, content, "coverImage", "coverPublicId", category, "authorName", "isPublished", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
         RETURNING id, title, slug, excerpt, content, "coverImage", "coverPublicId", category, "authorName", "isPublished", "createdAt", "updatedAt"`,
        id,
        input.title.trim(),
        uniqueSlug,
        input.excerpt.trim(),
        input.content.trim(),
        input.coverImage?.trim() || null,
        input.coverPublicId?.trim() || null,
        (input.category || "Study Tips").trim(),
        (input.authorName || "iTestPapers Team").trim(),
        input.isPublished ?? true
    );

    return mapRow(rows[0]);
}

export async function updateBlogPost(
    id: string,
    input: {
        title: string;
        slug?: string;
        excerpt: string;
        content: string;
        coverImage?: string | null;
        coverPublicId?: string | null;
        category?: string;
        authorName?: string;
        isPublished?: boolean;
    }
): Promise<BlogPostRecord | null> {
    await ensureBlogTable();
    const baseSlug = slugifyTitle(input.slug || input.title);
    const uniqueSlug = await resolveUniqueSlug(baseSlug, id);

    const rows = await prisma.$queryRawUnsafe<any[]>(
        `UPDATE "BlogPost"
         SET title = $1,
             slug = $2,
             excerpt = $3,
             content = $4,
             "coverImage" = $5,
             "coverPublicId" = $6,
             category = $7,
             "authorName" = $8,
             "isPublished" = $9,
             "updatedAt" = NOW()
         WHERE id = $10
         RETURNING id, title, slug, excerpt, content, "coverImage", "coverPublicId", category, "authorName", "isPublished", "createdAt", "updatedAt"`,
        input.title.trim(),
        uniqueSlug,
        input.excerpt.trim(),
        input.content.trim(),
        input.coverImage?.trim() || null,
        input.coverPublicId?.trim() || null,
        (input.category || "Study Tips").trim(),
        (input.authorName || "iTestPapers Team").trim(),
        input.isPublished ?? true,
        id
    );

    return rows.length > 0 ? mapRow(rows[0]) : null;
}

export async function deleteBlogPost(id: string): Promise<boolean> {
    await ensureBlogTable();
    const deleted = await prisma.$executeRawUnsafe('DELETE FROM "BlogPost" WHERE id = $1', id);
    return Number(deleted) > 0;
}
