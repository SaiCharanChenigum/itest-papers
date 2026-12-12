import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, context: RouteContext) {
    try {
        const session = await auth();
        if (!session?.user?.id || session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id } = await context.params;
        const body = await req.json();
        const isBlocked = Boolean(body?.isBlocked);

        if (id === session.user.id) {
            return NextResponse.json(
                { error: "You cannot block your own admin account." },
                { status: 400 }
            );
        }

        await prisma.$executeRawUnsafe(
            'ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "isBlocked" BOOLEAN NOT NULL DEFAULT false'
        );

        const updated = await prisma.$executeRawUnsafe(
            'UPDATE "User" SET "isBlocked" = $1, "updatedAt" = NOW() WHERE id = $2',
            isBlocked,
            id
        );

        if (!updated) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        return NextResponse.json({ success: true, id, isBlocked });
    } catch (error) {
        console.error("[ADMIN_USER_BLOCK_PATCH]", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
