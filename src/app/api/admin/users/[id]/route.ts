import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
    try {
        const session = await auth();
        if (!session?.user?.id || session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id } = await context.params;

        const user = await prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                role: true,
                createdAt: true,
                updatedAt: true,
                subscriptions: {
                    where: { planType: { not: "TOPIC" } },
                    orderBy: { createdAt: "desc" },
                    select: {
                        id: true,
                        planName: true,
                        planType: true,
                        class: true,
                        amount: true,
                        startsAt: true,
                        endsAt: true,
                        isActive: true,
                    },
                },
                payments: {
                    orderBy: { createdAt: "desc" },
                    select: {
                        id: true,
                        razorpayOrderId: true,
                        razorpayPaymentId: true,
                        amount: true,
                        currency: true,
                        status: true,
                        planName: true,
                        planType: true,
                        class: true,
                        createdAt: true,
                    },
                },
                orders: {
                    orderBy: { createdAt: "desc" },
                    select: {
                        id: true,
                        orderNumber: true,
                        status: true,
                        totalAmount: true,
                        deliveryFee: true,
                        paymentMethod: true,
                        address: true,
                        city: true,
                        state: true,
                        pincode: true,
                        createdAt: true,
                        items: {
                            select: {
                                id: true,
                                title: true,
                                materialType: true,
                                quantity: true,
                                priceAt: true,
                                chapter: {
                                    select: { title: true },
                                },
                            },
                        },
                    },
                },
            },
        });

        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        let isBlocked = false;
        let userClassLevel: number | null = null;
        try {
            const extraRows = await prisma.$queryRawUnsafe<Array<{ isBlocked: boolean | null; classLevel?: number | null }>>(
                'SELECT COALESCE("isBlocked", false) as "isBlocked", "classLevel" FROM "User" WHERE id = $1 LIMIT 1',
                id
            );
            isBlocked = Boolean(extraRows[0]?.isBlocked);
            if (extraRows[0]?.classLevel) {
                userClassLevel = Number(extraRows[0].classLevel);
            }
        } catch {
            try {
                const blockRows = await prisma.$queryRawUnsafe<Array<{ isBlocked: boolean | null }>>(
                    'SELECT COALESCE("isBlocked", false) as "isBlocked" FROM "User" WHERE id = $1 LIMIT 1',
                    id
                );
                isBlocked = Boolean(blockRows[0]?.isBlocked);
            } catch {
                // Ignore if column missing
            }
        }

        let topicUnlocks: Array<{
            id: string;
            contentTitle: string;
            contentType: string;
            chapterTitle: string;
            subjectName: string;
            subjectClass: number;
            startsAt: string;
            endsAt: string;
        }> = [];

        try {
            const rows = await prisma.$queryRawUnsafe<any[]>(
                `SELECT
                    utu.id,
                    utu."startsAt",
                    utu."endsAt",
                    c.title as "contentTitle",
                    c.type as "contentType",
                    ch.title as "chapterTitle",
                    s.name as "subjectName",
                    s.class as "subjectClass"
                 FROM "user_topic_unlocks" utu
                 JOIN "Content" c ON utu."contentId" = c.id
                 JOIN "Chapter" ch ON utu."chapterId" = ch.id
                 JOIN "Subject" s ON ch."subjectId" = s.id
                 WHERE utu."userId" = $1
                 ORDER BY utu."createdAt" DESC`,
                id
            );
            topicUnlocks = rows.map((r) => ({
                id: r.id,
                contentTitle: r.contentTitle,
                contentType: r.contentType,
                chapterTitle: r.chapterTitle,
                subjectName: r.subjectName,
                subjectClass: r.subjectClass,
                startsAt: new Date(r.startsAt).toISOString(),
                endsAt: new Date(r.endsAt).toISOString(),
            }));
        } catch {
            // Table may not exist yet
        }

        // Collect class details from User.classLevel, subscriptions, payments, or topicUnlocks
        const classSet = new Set<number>();
        if (userClassLevel) classSet.add(userClassLevel);
        for (const s of user.subscriptions) {
            if (s.class) classSet.add(s.class);
        }
        for (const p of user.payments) {
            if (p.class) classSet.add(p.class);
        }
        for (const t of topicUnlocks) {
            if (t.subjectClass) classSet.add(t.subjectClass);
        }
        const classes = Array.from(classSet).sort((a, b) => a - b);

        // Latest saved delivery address (if user has placed any delivery order)
        const latestOrder = user.orders[0];
        const savedAddress = latestOrder
            ? {
                  address: latestOrder.address,
                  city: latestOrder.city,
                  state: latestOrder.state,
                  pincode: latestOrder.pincode,
              }
            : null;

        return NextResponse.json({
            user: {
                ...user,
                isBlocked,
                classes,
                savedAddress,
                topicUnlocks,
            },
        });
    } catch (error) {
        console.error("[ADMIN_USER_DETAILS_GET]", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
