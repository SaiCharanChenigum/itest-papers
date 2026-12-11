import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { createBlogPost, getAllBlogPosts } from "@/lib/blog";

export async function GET() {
    try {
        const session = await auth();
        if (!session?.user || session.user.role !== "ADMIN") {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const posts = await getAllBlogPosts({ publishedOnly: false });
        return NextResponse.json({ posts });
    } catch (error) {
        console.error("[ADMIN_BLOGS_GET]", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user || session.user.role !== "ADMIN") {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const body = await req.json();
        const {
            title,
            slug,
            excerpt,
            content,
            coverImage,
            coverPublicId,
            category,
            authorName,
            isPublished,
        } = body;

        if (!title?.trim() || !content?.trim()) {
            return NextResponse.json(
                { error: "Title and content are required." },
                { status: 400 }
            );
        }

        const fallbackExcerpt =
            excerpt?.trim() ||
            content.trim().replace(/\s+/g, " ").slice(0, 160) + (content.trim().length > 160 ? "..." : "");

        const post = await createBlogPost({
            title,
            slug,
            excerpt: fallbackExcerpt,
            content,
            coverImage,
            coverPublicId,
            category,
            authorName,
            isPublished: typeof isPublished === "boolean" ? isPublished : true,
        });

        return NextResponse.json({ success: true, post }, { status: 201 });
    } catch (error) {
        console.error("[ADMIN_BLOGS_POST]", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}
