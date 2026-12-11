import Link from "next/link";
import { notFound } from "next/navigation";
import { getBlogPostBySlug } from "@/lib/blog";
import { ArrowLeft, Calendar, Clock, User } from "lucide-react";

export const dynamic = "force-dynamic";

interface BlogPostPageProps {
    params: Promise<{ slug: string }>;
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
    const { slug } = await params;
    const post = await getBlogPostBySlug(slug, { publishedOnly: true });

    if (!post) {
        return notFound();
    }

    const words = post.content.trim().split(/\s+/).filter(Boolean).length;
    const readMinutes = Math.max(1, Math.ceil(words / 180));
    const formattedDate = new Date(post.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });

    const paragraphs = post.content
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);

    return (
        <article className="section-padding bg-slate-50/40 min-h-[75vh]">
            <div className="container-main max-w-3xl">
                <Link
                    href="/blog"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary mb-6 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" /> Back to All Articles
                </Link>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    {post.coverImage && (
                        <div className="aspect-video w-full bg-slate-100 overflow-hidden">
                            <img
                                src={post.coverImage}
                                alt={post.title}
                                className="w-full h-full object-cover"
                            />
                        </div>
                    )}

                    <div className="p-6 sm:p-10 space-y-6">
                        <div className="space-y-3">
                            <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-primary/10 text-primary">
                                {post.category}
                            </span>
                            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 leading-tight">
                                {post.title}
                            </h1>
                            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-500 pt-1">
                                <span className="inline-flex items-center gap-1.5">
                                    <User className="w-4 h-4 text-slate-400" /> {post.authorName}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <Calendar className="w-4 h-4 text-slate-400" /> {formattedDate}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <Clock className="w-4 h-4 text-slate-400" /> {readMinutes} min read
                                </span>
                            </div>
                        </div>

                        <div className="border-t border-slate-100 pt-6 space-y-4 text-slate-700 leading-relaxed text-base">
                            {paragraphs.map((para, idx) => (
                                <p key={idx} className="whitespace-pre-line">
                                    {para}
                                </p>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </article>
    );
}
