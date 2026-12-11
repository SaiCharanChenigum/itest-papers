import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { v2 as cloudinary } from "cloudinary";
import { deleteBlogPost, getBlogPostById, updateBlogPost } from "@/lib/blog";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

interface RouteContext {
    params: Promise<{ id: string }>;
}

async function deleteCloudinaryImage(publicId?: string | null) {
    if (!publicId) return;
    try {
        await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
    } catch (err) {
        console.error("[CLOUDINARY_BLOG_DELETE_ERROR]", publicId, err);
    }
}

export async function PUT(req: NextRequest, context: RouteContext) {
    try {
        const session = await auth();
        if (!session?.user || session.user.role !== "ADMIN") {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const { id } = await context.params;
        const existingPost = await getBlogPostById(id);
        if (!existingPost) {
            return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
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

        const post = await updateBlogPost(id, {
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

        // Clean up old Cloudinary image if it was replaced or removed
        if (
            existingPost.coverPublicId &&
            existingPost.coverPublicId !== (coverPublicId?.trim() || null)
        ) {
            await deleteCloudinaryImage(existingPost.coverPublicId);
        }

        return NextResponse.json({ success: true, post });
    } catch (error) {
        console.error("[ADMIN_BLOGS_PUT]", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
    try {
        const session = await auth();
        if (!session?.user || session.user.role !== "ADMIN") {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const { id } = await context.params;
        const existingPost = await getBlogPostById(id);
        if (!existingPost) {
            return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
        }

        const deleted = await deleteBlogPost(id);
        if (!deleted) {
            return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
        }

        // Delete cover image from Cloudinary when blog is deleted
        if (existingPost.coverPublicId) {
            await deleteCloudinaryImage(existingPost.coverPublicId);
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("[ADMIN_BLOGS_DELETE]", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}
