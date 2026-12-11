"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { BlogPostRecord } from "@/lib/blog";
import { ArrowRight, Calendar, Clock, Search, BookOpen } from "lucide-react";

function estimateReadMinutes(text: string): number {
    const words = (text || "").trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 180));
}

export default function BlogListClient({ posts }: { posts: BlogPostRecord[] }) {
    const [selectedCategory, setSelectedCategory] = useState<string>("All");
    const [searchQuery, setSearchQuery] = useState("");

    const categories = useMemo(() => {
        const unique = Array.from(new Set(posts.map((p) => p.category || "Study Tips")));
        return ["All", ...unique];
    }, [posts]);

    const filteredPosts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return posts.filter((post) => {
            const matchesCategory = selectedCategory === "All" || post.category === selectedCategory;
            const matchesSearch =
                !q ||
                post.title.toLowerCase().includes(q) ||
                post.excerpt.toLowerCase().includes(q) ||
                post.category.toLowerCase().includes(q);
            return matchesCategory && matchesSearch;
        });
    }, [posts, selectedCategory, searchQuery]);

    if (posts.length === 0) {
        return (
            <div className="max-w-xl mx-auto text-center py-16 px-6 rounded-2xl border border-dashed border-slate-200 bg-white">
                <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
                    <BookOpen className="w-7 h-7" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">Articles Coming Soon</h2>
                <p className="text-sm text-slate-500">
                    Our educators are preparing exam guides, Biology &amp; Chemistry study tips, and board paper strategies. Check back shortly!
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Filter & Search Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => setSelectedCategory(cat)}
                            className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                                selectedCategory === cat
                                    ? "bg-primary text-primary-foreground shadow-xs"
                                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                            }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                <div className="relative w-full md:w-72">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search articles..."
                        className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                </div>
            </div>

            {/* Posts Grid */}
            {filteredPosts.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500 bg-white rounded-2xl border border-slate-200">
                    No articles matched your search.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredPosts.map((post) => {
                        const mins = estimateReadMinutes(post.content);
                        const formattedDate = new Date(post.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                        });

                        return (
                            <Link
                                key={post.id}
                                href={`/blog/${post.slug}`}
                                className="group rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col"
                            >
                                {post.coverImage ? (
                                    <div className="aspect-video w-full overflow-hidden bg-slate-100">
                                        <img
                                            src={post.coverImage}
                                            alt={post.title}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                    </div>
                                ) : (
                                    <div className="h-3 bg-gradient-to-r from-primary via-teal-500 to-cyan-500" />
                                )}

                                <div className="p-5 flex-1 flex flex-col">
                                    <div className="flex items-center justify-between gap-2 mb-3">
                                        <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
                                            {post.category}
                                        </span>
                                        <span className="text-xs text-slate-400 flex items-center gap-1">
                                            <Clock className="w-3 h-3" /> {mins} min read
                                        </span>
                                    </div>

                                    <h2 className="text-lg font-bold text-slate-900 group-hover:text-primary transition-colors line-clamp-2 mb-2">
                                        {post.title}
                                    </h2>

                                    <p className="text-sm text-slate-600 line-clamp-3 flex-1 mb-4">
                                        {post.excerpt}
                                    </p>

                                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                                        <span className="flex items-center gap-1">
                                            <Calendar className="w-3.5 h-3.5" /> {formattedDate}
                                        </span>
                                        <span className="font-semibold text-primary inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                                            Read Article <ArrowRight className="w-3.5 h-3.5" />
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
