import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getPricingRates } from "@/lib/pricing";
import { getPrintedCopyEligibility, resolvePrintedCopyPrice } from "@/lib/printed-price";

export async function GET(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
        }

        const [rows, rates, eligibility] = await Promise.all([
            prisma.$queryRawUnsafe<any[]>(`
                SELECT 
                    ci.id, 
                    ci."chapterId", 
                    ci."materialType", 
                    ci.title as "customTitle", 
                    ci.quantity,
                    ch.title as "chapterTitle",
                    s.id as "subjectId",
                    s.name as "subjectName",
                    s.class as "subjectClass",
                    COALESCE(s.board, 'ICSE') as "board"
                FROM "cart_items" ci
                JOIN "Chapter" ch ON ci."chapterId" = ch.id
                JOIN "Subject" s ON ch."subjectId" = s.id
                WHERE ci."userId" = $1
                ORDER BY ci."createdAt" DESC
            `, session.user.id),
            getPricingRates(),
            getPrintedCopyEligibility(session.user.id),
        ]);

        const formatSlotName = (typeStr: string | null) => {
            if (!typeStr) return "Notes";
            return typeStr
                .replace(/_/g, ' ')
                .toLowerCase()
                .replace(/\b\w/g, (c: string) => c.toUpperCase());
        };

        const formattedItems = rows.map(item => {
            const slotLabel = formatSlotName(item.materialType);
            const displayTitle = item.customTitle || `${item.chapterTitle} (${slotLabel})`;
            const { price, isDiscounted } = resolvePrintedCopyPrice({
                eligibility,
                rates,
                chapterId: item.chapterId,
                materialType: item.materialType || "NOTES",
                subjectId: item.subjectId,
                subjectClass: item.subjectClass,
                board: item.board,
            });

            return {
                id: item.id,
                chapterId: item.chapterId,
                materialType: item.materialType || "NOTES",
                quantity: item.quantity,
                title: displayTitle,
                subjectName: item.subjectName,
                className: `Class ${item.subjectClass}`,
                price,
                isDiscounted,
            };
        });

        return NextResponse.json({ success: true, cartItems: formattedItems });
    } catch (error: any) {
        console.error("Cart GET error:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch cart" }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const itemsToAdd: Array<{ chapterId: string; materialType?: string; title?: string }> = 
            Array.isArray(body.items) && body.items.length > 0 
                ? body.items 
                : body.chapterId 
                    ? [{ chapterId: body.chapterId, materialType: body.materialType, title: body.title }] 
                    : [];

        if (itemsToAdd.length === 0) {
            return NextResponse.json({ success: false, error: "No items provided" }, { status: 400 });
        }

        const eligibility = await getPrintedCopyEligibility(session.user.id);

        for (const item of itemsToAdd) {
            const matType = item.materialType || "NOTES";

            // Backend access check: only allow adding free or unlocked documents
            const contentRows = await prisma.$queryRawUnsafe<Array<{
                isFree: boolean;
                subjectId: string;
                subjectClass: number;
                board: string;
            }>>(
                `SELECT c."isFree", s.id as "subjectId", s.class as "subjectClass", COALESCE(s.board, 'ICSE') as "board"
                 FROM "Content" c
                 JOIN "Chapter" ch ON c."chapterId" = ch.id
                 JOIN "Subject" s ON ch."subjectId" = s.id
                 WHERE c."chapterId" = $1 AND c.type = $2
                 LIMIT 1`,
                item.chapterId,
                matType
            );

            if (contentRows.length === 0) {
                return NextResponse.json(
                    { success: false, error: "Study material not found." },
                    { status: 404 }
                );
            }

            const row = contentRows[0];
            const boardUpper = (row.board || "ICSE").toUpperCase();
            const hasSub =
                eligibility.hasCombo ||
                (boardUpper === "IGCSE" && eligibility.hasIgcseFull) ||
                (boardUpper !== "IGCSE" && eligibility.unlockedClasses.has(row.subjectClass)) ||
                eligibility.unlockedSubjectIds.has(row.subjectId);
            const hasTopic = eligibility.unlockedChapterMaterialKeys.has(`${item.chapterId}:${matType}`);

            if (!row.isFree && !hasSub && !hasTopic) {
                return NextResponse.json(
                    { success: false, error: "Please unlock this document before adding its printed copy to your cart." },
                    { status: 403 }
                );
            }

            // Check if this exact chapter + materialType is already in cart
            const existing = await prisma.$queryRawUnsafe<any[]>(
                'SELECT id, quantity FROM "cart_items" WHERE "userId" = $1 AND "chapterId" = $2 AND "materialType" = $3',
                session.user.id,
                item.chapterId,
                matType
            );

            if (existing && existing.length > 0) {
                await prisma.$executeRawUnsafe(
                    'UPDATE "cart_items" SET quantity = quantity + 1, "updatedAt" = NOW() WHERE id = $1',
                    existing[0].id
                );
            } else {
                const newId = `cuid_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
                await prisma.$executeRawUnsafe(
                    'INSERT INTO "cart_items" (id, "userId", "chapterId", "materialType", title, quantity, "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, 1, NOW(), NOW())',
                    newId,
                    session.user.id,
                    item.chapterId,
                    matType,
                    item.title || null
                );
            }
        }

        return NextResponse.json({ success: true, count: itemsToAdd.length });
    } catch (error: any) {
        console.error("Cart POST error:", error);
        return NextResponse.json({ success: false, error: "Failed to add to cart" }, { status: 500 });
    }
}
