import { NextResponse } from "next/server";
import { getSocialLinks } from "@/lib/social";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const links = await getSocialLinks();
        return NextResponse.json(
            { links },
            {
                headers: {
                    "Cache-Control": "no-store, max-age=0",
                },
            }
        );
    } catch (error) {
        console.error("[PUBLIC_SOCIAL_LINKS_GET]", error);
        return NextResponse.json({ links: {} }, { status: 500 });
    }
}
