"use client";

import { useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import type { BlogPostRecord } from "@/lib/blog";
import {
    Newspaper,
    Plus,
    Pencil,
    Trash2,
    ExternalLink,
    CheckCircle2,
    AlertCircle,
    Loader2,
    Eye,
    EyeOff,
    X,
    UploadCloud,
    Image as ImageIcon,
} from "lucide-react";

interface BlogManagerProps {
    initialPosts: BlogPostRecord[];
}

const BLOG_CATEGORIES = [
    "Study Tips",
    "ICSE Biology",
    "ICSE Chemistry",
    "IGCSE",
    "Exam Strategy",
    "Announcements",
];

const EMPTY_FORM = {
    title: "",
    slug: "",
    category: "Study Tips",
    authorName: "iTestPapers Team",
    coverImage: "",
    coverPublicId: "",
    excerpt: "",
    content: "",
    isPublished: true,
};

export default function BlogManager({ initialPosts }: BlogManagerProps) {
    const [posts, setPosts] = useState<BlogPostRecord[]>(initialPosts);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState(EMPTY_FORM);
    const [isUploadingImage, setIsUploadingImage] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const [customCategories, setCustomCategories] = useState<string[]>([]);
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState("");
    const fileInputRef = useRef<HTMLInputElement>(null);

    const availableCategories = useMemo(() => {
        const fromPosts = posts.map((p) => p.category).filter(Boolean);
        return Array.from(new Set([...BLOG_CATEGORIES, ...fromPosts, ...customCategories]));
    }, [posts, customCategories]);

    const handleAddCategory = () => {
        const trimmed = newCategoryName.trim();
        if (!trimmed) return;
        if (!availableCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
            setCustomCategories((prev) => [...prev, trimmed]);
        }
        setForm((prev) => ({ ...prev, category: trimmed }));
        setNewCategoryName("");
        setIsAddingCategory(false);
    };

    const openCreateForm = () => {
        setEditingId(null);
        setForm(EMPTY_FORM);
        setShowForm(true);
        setMessage(null);
    };

    const openEditForm = (post: BlogPostRecord) => {
        setEditingId(post.id);
        setForm({
            title: post.title,
            slug: post.slug,
            category: post.category || "Study Tips",
            authorName: post.authorName || "iTestPapers Team",
            coverImage: post.coverImage || "",
            coverPublicId: post.coverPublicId || "",
            excerpt: post.excerpt,
            content: post.content,
            isPublished: post.isPublished,
        });
        setShowForm(true);
        setMessage(null);
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingId(null);
        setForm(EMPTY_FORM);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploadingImage(true);
        setMessage(null);

        try {
            const formData = new FormData();
            formData.append("file", file);

            const res = await fetch("/api/admin/blogs/upload-image", {
                method: "POST",
                body: formData,
            });
            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Image upload failed");
            }

            setForm((prev) => ({
                ...prev,
                coverImage: data.imageUrl,
                coverPublicId: data.publicId,
            }));
        } catch (err: any) {
            setMessage({
                type: "error",
                text: err?.message || "Failed to upload cover image to Cloudinary.",
            });
        } finally {
            setIsUploadingImage(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    };

    const handleRemoveCoverImage = () => {
        setForm((prev) => ({
            ...prev,
            coverImage: "",
            coverPublicId: "",
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title.trim() || !form.content.trim()) {
            setMessage({ type: "error", text: "Title and article content are required." });
            return;
        }

        setIsSaving(true);
        setMessage(null);

        try {
            const url = editingId ? `/api/admin/blogs/${editingId}` : "/api/admin/blogs";
            const method = editingId ? "PUT" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || "Failed to save blog post");
            }

            if (editingId) {
                setPosts((prev) => prev.map((p) => (p.id === editingId ? data.post : p)));
                setMessage({ type: "success", text: "Blog post updated successfully!" });
            } else {
                setPosts((prev) => [data.post, ...prev]);
                setMessage({ type: "success", text: "New blog post published!" });
            }

            closeForm();
        } catch (err: any) {
            setMessage({ type: "error", text: err?.message || "Failed to save blog post." });
        } finally {
            setIsSaving(false);
        }
    };

    const handleTogglePublish = async (post: BlogPostRecord) => {
        try {
            const res = await fetch(`/api/admin/blogs/${post.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: post.title,
                    slug: post.slug,
                    excerpt: post.excerpt,
                    content: post.content,
                    coverImage: post.coverImage,
                    coverPublicId: post.coverPublicId,
                    category: post.category,
                    authorName: post.authorName,
                    isPublished: !post.isPublished,
                }),
            });
            const data = await res.json();
            if (res.ok && data.post) {
                setPosts((prev) => prev.map((p) => (p.id === post.id ? data.post : p)));
            }
        } catch {
            setMessage({ type: "error", text: "Failed to update publish status." });
        }
    };

    const handleDelete = async (post: BlogPostRecord) => {
        if (!window.confirm(`Delete "${post.title}"? This will also remove its cover image from Cloudinary.`)) return;

        setDeletingId(post.id);
        try {
            const res = await fetch(`/api/admin/blogs/${post.id}`, {
                method: "DELETE",
            });
            if (!res.ok) throw new Error("Failed to delete post");
            setPosts((prev) => prev.filter((p) => p.id !== post.id));
            setMessage({ type: "success", text: `Deleted "${post.title}" and cleaned up its Cloudinary image.` });
        } catch {
            setMessage({ type: "error", text: "Could not delete blog post." });
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <Card className="p-6 bg-white border border-border shadow-sm space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <Newspaper className="h-6 w-6 text-indigo-600" />
                        <h2 className="text-xl font-bold text-foreground">Blog Management</h2>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        Create, edit, publish, or remove articles shown on the public{" "}
                        <a href="/blog" target="_blank" rel="noreferrer" className="text-primary font-semibold hover:underline">
                            /blog
                        </a>{" "}
                        page.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <a
                        href="/blog"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                    >
                        <ExternalLink className="h-3.5 w-3.5" /> View Blog
                    </a>
                    <Button type="button" size="sm" onClick={openCreateForm} className="gap-1.5 font-semibold">
                        <Plus className="h-4 w-4" /> New Post
                    </Button>
                </div>
            </div>

            {message && (
                <div
                    className={`p-3.5 rounded-xl text-sm flex items-center justify-between gap-2.5 ${
                        message.type === "success"
                            ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                            : "bg-red-50 text-red-900 border border-red-200"
                    }`}
                >
                    <div className="flex items-center gap-2">
                        {message.type === "success" ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                        ) : (
                            <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
                        )}
                        <span>{message.text}</span>
                    </div>
                    <button type="button" onClick={() => setMessage(null)} className="opacity-60 hover:opacity-100">
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Create / Edit Form */}
            {showForm && (
                <form
                    onSubmit={handleSubmit}
                    className="p-5 rounded-2xl border border-indigo-200 bg-indigo-50/30 space-y-4"
                >
                    <div className="flex items-center justify-between">
                        <h3 className="font-bold text-base text-slate-900">
                            {editingId ? "Edit Blog Post" : "Create New Blog Post"}
                        </h3>
                        <button
                            type="button"
                            onClick={closeForm}
                            className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="blog-title">Title *</Label>
                            <Input
                                id="blog-title"
                                value={form.title}
                                onChange={(e) => setForm({ ...form, title: e.target.value })}
                                placeholder="e.g. How to Score 95+ in ICSE Class 10 Biology"
                                required
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="blog-slug">URL Slug (optional, auto-generated)</Label>
                            <Input
                                id="blog-slug"
                                value={form.slug}
                                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                                placeholder="how-to-score-95-in-icse-biology"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="blog-category">Category</Label>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsAddingCategory((prev) => !prev);
                                        setNewCategoryName("");
                                    }}
                                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                                >
                                    {isAddingCategory ? "Choose Existing" : "+ Add New Category"}
                                </button>
                            </div>
                            {isAddingCategory ? (
                                <div className="flex items-center gap-2">
                                    <Input
                                        id="blog-new-category"
                                        value={newCategoryName}
                                        onChange={(e) => setNewCategoryName(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                e.preventDefault();
                                                handleAddCategory();
                                            }
                                        }}
                                        placeholder="Enter new category name..."
                                    />
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={handleAddCategory}
                                        disabled={!newCategoryName.trim()}
                                        className="shrink-0"
                                    >
                                        Add
                                    </Button>
                                </div>
                            ) : (
                                <select
                                    id="blog-category"
                                    value={form.category}
                                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                                    className="flex h-10 w-full rounded-md border border-input bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                >
                                    {availableCategories.map((cat) => (
                                        <option key={cat} value={cat}>
                                            {cat}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="blog-author">Author Name</Label>
                            <Input
                                id="blog-author"
                                value={form.authorName}
                                onChange={(e) => setForm({ ...form, authorName: e.target.value })}
                                placeholder="iTestPapers Team"
                            />
                        </div>
                    </div>

                    {/* Direct Cloudinary Image Upload */}
                    <div className="space-y-2">
                        <Label>Cover Image (optional)</Label>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleImageFileChange}
                            className="hidden"
                        />

                        {form.coverImage ? (
                            <div className="p-3 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                    <img
                                        src={form.coverImage}
                                        alt="Cover preview"
                                        className="w-24 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                                    />
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                                            <CheckCircle2 className="w-3.5 h-3.5" /> Uploaded to Cloudinary
                                        </p>
                                        <p className="text-[11px] text-slate-400 truncate max-w-xs">
                                            {form.coverPublicId || form.coverImage}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        disabled={isUploadingImage}
                                        onClick={() => fileInputRef.current?.click()}
                                        className="text-xs gap-1.5"
                                    >
                                        <UploadCloud className="w-3.5 h-3.5" /> Replace
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={handleRemoveCoverImage}
                                        className="text-xs text-red-600 border-red-200 hover:bg-red-50"
                                    >
                                        Remove
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <button
                                type="button"
                                disabled={isUploadingImage}
                                onClick={() => fileInputRef.current?.click()}
                                className="w-full p-5 rounded-xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-white hover:bg-indigo-50/30 transition-colors flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer disabled:opacity-60"
                            >
                                {isUploadingImage ? (
                                    <>
                                        <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
                                        <span className="text-xs font-semibold text-indigo-700">
                                            Uploading image to Cloudinary...
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <div className="w-9 h-9 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                            <ImageIcon className="w-4 h-4" />
                                        </div>
                                        <span className="text-xs sm:text-sm font-semibold text-slate-700">
                                            Click to upload cover image
                                        </span>
                                    </>
                                )}
                            </button>
                        )}

                        <p className="text-[11px] text-slate-500">
                            Recommended resolution: <strong>1200 × 675 px (16:9 landscape)</strong> only. Supports JPG, PNG, WebP up to 5 MB.
                        </p>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="blog-excerpt">Short Summary / Excerpt (optional)</Label>
                        <Input
                            id="blog-excerpt"
                            value={form.excerpt}
                            onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                            placeholder="Brief 1-2 line preview shown on the blog listing page..."
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="blog-content">Article Content *</Label>
                        <textarea
                            id="blog-content"
                            rows={8}
                            value={form.content}
                            onChange={(e) => setForm({ ...form, content: e.target.value })}
                            placeholder="Write your full article here. Separate paragraphs with a blank line."
                            required
                            className="w-full rounded-lg border border-input bg-white p-3 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={form.isPublished}
                                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                                className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4"
                            />
                            Publish immediately on /blog
                        </label>

                        <div className="flex items-center gap-2">
                            <Button type="button" variant="outline" onClick={closeForm}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSaving || isUploadingImage} className="gap-1.5 font-semibold">
                                {isSaving ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                                    </>
                                ) : editingId ? (
                                    "Update Post"
                                ) : (
                                    "Create Post"
                                )}
                            </Button>
                        </div>
                    </div>
                </form>
            )}

            {/* Posts List */}
            {posts.length === 0 ? (
                <div className="py-10 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                    <p className="text-sm text-slate-500">
                        No blog posts yet. Click <strong>New Post</strong> to publish your first article.
                    </p>
                </div>
            ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {posts.map((post) => (
                        <div
                            key={post.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white hover:bg-slate-50/60 transition-colors"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                {post.coverImage && (
                                    <img
                                        src={post.coverImage}
                                        alt={post.title}
                                        className="w-16 h-11 rounded-lg object-cover border border-slate-200 shrink-0 hidden sm:block"
                                    />
                                )}
                                <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h4 className="font-bold text-sm sm:text-base text-slate-900 truncate">
                                            {post.title}
                                        </h4>
                                        <span
                                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                                                post.isPublished
                                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                                    : "bg-slate-100 text-slate-600 border-slate-200"
                                            }`}
                                        >
                                            {post.isPublished ? "Published" : "Draft"}
                                        </span>
                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                                            {post.category}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 line-clamp-1">{post.excerpt}</p>
                                    <p className="text-[11px] text-slate-400">
                                        /blog/{post.slug} · {new Date(post.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                                {post.isPublished && (
                                    <a
                                        href={`/blog/${post.slug}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="p-2 rounded-lg text-slate-500 hover:text-primary hover:bg-slate-100 transition-colors"
                                        title="Open article"
                                    >
                                        <ExternalLink className="w-4 h-4" />
                                    </a>
                                )}
                                <button
                                    type="button"
                                    onClick={() => handleTogglePublish(post)}
                                    className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                                    title={post.isPublished ? "Unpublish (move to Draft)" : "Publish"}
                                >
                                    {post.isPublished ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => openEditForm(post)}
                                    className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                                    title="Edit post"
                                >
                                    <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    disabled={deletingId === post.id}
                                    onClick={() => handleDelete(post)}
                                    className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-40"
                                    title="Delete post"
                                >
                                    {deletingId === post.id ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Trash2 className="w-4 h-4" />
                                    )}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </Card>
    );
}
