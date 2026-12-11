import { getAllBlogPosts } from "@/lib/blog";
import BlogListClient from "@/components/blog/BlogListClient";

export const dynamic = "force-dynamic";

export const metadata = {
    title: "Blog & Study Guides | iTestPapers",
    description: "Exam tips, ICSE & IGCSE Biology and Chemistry study strategies, and updates from iTestPapers.",
};

export default async function BlogPage() {
    const posts = await getAllBlogPosts({ publishedOnly: true });

    return (
        <section className="section-padding bg-slate-50/50 min-h-[75vh]">
            <div className="container-main">
                <div className="text-center max-w-2xl mx-auto mb-12">
                    <span className="inline-block text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-3 py-1 rounded-full mb-3">
                        iTestPapers Blog
                    </span>
                    <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
                        Study Tips, Guides &amp; Exam Updates
                    </h1>
                    <p className="text-base sm:text-lg text-muted-foreground">
                        Practical strategies, chapter breakdowns, and revision guides for ICSE &amp; IGCSE Biology and Chemistry.
                    </p>
                </div>

                <BlogListClient posts={posts} />
            </div>
        </section>
    );
}
