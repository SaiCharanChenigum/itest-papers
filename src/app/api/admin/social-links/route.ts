import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getSocialLinks, saveSocialLinks } from "@/lib/social";

export async function GET() {
    try {
        const session = await auth();
        if (!session?.user || session.user.role !== "ADMIN") {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const links = await getSocialLinks();
        return NextResponse.json({ links });
    } catch (error) {
        console.error("[ADMIN_SOCIAL_LINKS_GET]", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}

export async function PUT(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user || session.user.role !== "ADMIN") {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const body = await req.json();
        const linksPayload = body?.links ?? body;

        if (!linksPayload || typeof linksPayload !== "object") {
            return NextResponse.json({ error: "Invalid social links payload" }, { status: 400 });
        }

        const savedLinks = await saveSocialLinks({
            whatsapp: typeof linksPayload.whatsapp === "string" ? linksPayload.whatsapp : "",
            instagram: typeof linksPayload.instagram === "string" ? linksPayload.instagram : "",
            youtube: typeof linksPayload.youtube === "string" ? linksPayload.youtube : "",
            x: typeof linksPayload.x === "string" ? linksPayload.x : "",
            facebook: typeof linksPayload.facebook === "string" ? linksPayload.facebook : "",
            linkedin: typeof linksPayload.linkedin === "string" ? linksPayload.linkedin : "",
            telegram: typeof linksPayload.telegram === "string" ? linksPayload.telegram : "",
            whatsappChatNumber: typeof linksPayload.whatsappChatNumber === "string" ? linksPayload.whatsappChatNumber : "",
            whatsappChatMessage: typeof linksPayload.whatsappChatMessage === "string" ? linksPayload.whatsappChatMessage : "",
        });

        return NextResponse.json({ success: true, links: savedLinks });
    } catch (error) {
        console.error("[ADMIN_SOCIAL_LINKS_PUT]", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}
