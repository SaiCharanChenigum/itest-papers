"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
    Share2,
    Save,
    Loader2,
    CheckCircle2,
    AlertCircle,
    Trash2,
    ExternalLink,
    MessageCircle,
    Copy,
} from "lucide-react";
import { SOCIAL_PLATFORMS, SocialPlatformIcon } from "@/components/SocialIcons";
import { buildWhatsAppChatUrl, normalizeSocialUrl, type SocialLinks } from "@/lib/social-config";

interface SocialLinksManagerProps {
    initialLinks: SocialLinks;
}

export default function SocialLinksManager({ initialLinks }: SocialLinksManagerProps) {
    const [links, setLinks] = useState<SocialLinks>(initialLinks);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const handleChange = (key: keyof SocialLinks, value: string) => {
        setLinks((prev) => ({ ...prev, [key]: value }));
        if (message) setMessage(null);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setMessage(null);

        try {
            const res = await fetch("/api/admin/social-links", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ links }),
            });

            if (!res.ok) {
                throw new Error("Failed to save social links");
            }

            const data = await res.json();
            if (data.links) {
                setLinks(data.links);
            }

            setMessage({
                type: "success",
                text: "Social links & floating WhatsApp settings saved! Changes are now live on the website.",
            });
        } catch (err: any) {
            console.error("Failed to save social links:", err);
            setMessage({
                type: "error",
                text: err?.message || "Could not save social media links. Please try again.",
            });
        } finally {
            setIsSaving(false);
        }
    };

    const activePlatforms = SOCIAL_PLATFORMS.filter(
        (p) => normalizeSocialUrl(p.key, links[p.key]).length > 0
    );

    const floatingWhatsAppUrl = buildWhatsAppChatUrl(
        links.whatsappChatNumber,
        links.whatsappChatMessage
    );

    return (
        <Card className="p-6 bg-white border border-border shadow-sm space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <Share2 className="h-6 w-6 text-teal-600" />
                        <h2 className="text-xl font-bold text-foreground">Social Links &amp; Floating WhatsApp</h2>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        Manage your website footer social icons and the floating WhatsApp support button.
                    </p>
                </div>
                <span className="shrink-0 text-xs font-semibold px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                    {activePlatforms.length} Footer {activePlatforms.length === 1 ? "Icon" : "Icons"}
                </span>
            </div>

            {message && (
                <div
                    className={`p-3.5 rounded-xl text-sm flex items-start gap-2.5 ${
                        message.type === "success"
                            ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                            : "bg-red-50 text-red-900 border border-red-200"
                    }`}
                >
                    {message.type === "success" ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                        <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <span>{message.text}</span>
                </div>
            )}

            <form onSubmit={handleSave} className="space-y-6">
                {/* Dedicated Floating WhatsApp Chat Button Settings */}
                <div className="p-4 sm:p-5 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                            <span className="w-9 h-9 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-xs">
                                <SocialPlatformIcon platform="whatsapp" className="w-4 h-4" />
                            </span>
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                                    Floating WhatsApp Chat Button
                                </h3>
                                <p className="text-xs text-slate-600">
                                    Appears in the bottom-right corner across the website. Leave blank to hide it.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 self-start sm:self-center">
                            {links.whatsapp && !links.whatsappChatNumber && (
                                <button
                                    type="button"
                                    onClick={() => handleChange("whatsappChatNumber", links.whatsapp)}
                                    className="text-xs font-medium text-emerald-700 hover:text-emerald-800 bg-white border border-emerald-200 px-2.5 py-1 rounded-lg inline-flex items-center gap-1 hover:bg-emerald-50 transition-colors"
                                >
                                    <Copy className="w-3 h-3" /> Use Footer WhatsApp
                                </button>
                            )}
                            <span
                                className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                                    floatingWhatsAppUrl
                                        ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                                        : "bg-slate-100 text-slate-600 border-slate-200"
                                }`}
                            >
                                {floatingWhatsAppUrl ? "Active on Website" : "Hidden"}
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label
                                    htmlFor="floating-whatsapp-number"
                                    className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                                >
                                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                                    WhatsApp Chat Number or Link
                                </label>
                                <div className="flex items-center gap-1.5">
                                    {floatingWhatsAppUrl && (
                                        <a
                                            href={floatingWhatsAppUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-emerald-100/70"
                                        >
                                            <ExternalLink className="w-3 h-3" /> Test Chat
                                        </a>
                                    )}
                                    {links.whatsappChatNumber && (
                                        <button
                                            type="button"
                                            onClick={() => handleChange("whatsappChatNumber", "")}
                                            className="text-xs text-slate-400 hover:text-red-600 inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-red-50 transition-colors"
                                        >
                                            <Trash2 className="w-3 h-3" /> Clear
                                        </button>
                                    )}
                                </div>
                            </div>
                            <input
                                id="floating-whatsapp-number"
                                type="text"
                                value={links.whatsappChatNumber}
                                onChange={(e) => handleChange("whatsappChatNumber", e.target.value)}
                                placeholder="+91 9876543210 or https://wa.me/919876543210"
                                className="w-full px-3 py-2 text-sm bg-white border border-emerald-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                            />
                            <p className="text-[11px] text-slate-500">
                                Include country code (e.g. +91 for India). Clicking the floating icon opens WhatsApp chat with this number.
                            </p>
                        </div>

                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label
                                    htmlFor="floating-whatsapp-message"
                                    className="text-xs font-semibold text-slate-700"
                                >
                                    Pre-filled Chat Message (Optional)
                                </label>
                                {links.whatsappChatMessage && (
                                    <button
                                        type="button"
                                        onClick={() => handleChange("whatsappChatMessage", "")}
                                        className="text-xs text-slate-400 hover:text-red-600 inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-red-50 transition-colors"
                                    >
                                        <Trash2 className="w-3 h-3" /> Clear
                                    </button>
                                )}
                            </div>
                            <input
                                id="floating-whatsapp-message"
                                type="text"
                                value={links.whatsappChatMessage}
                                onChange={(e) => handleChange("whatsappChatMessage", e.target.value)}
                                placeholder="Hi! I have a question about iTestPapers."
                                className="w-full px-3 py-2 text-sm bg-white border border-emerald-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                            />
                            <p className="text-[11px] text-slate-500">
                                Automatically pre-filled when a student clicks the floating WhatsApp icon.
                            </p>
                        </div>
                    </div>

                    <div className="flex justify-end pt-1">
                        <Button
                            type="submit"
                            size="sm"
                            disabled={isSaving}
                            className="gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            {isSaving ? (
                                <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving...
                                </>
                            ) : (
                                <>
                                    <Save className="h-3.5 w-3.5" /> Save WhatsApp Settings
                                </>
                            )}
                        </Button>
                    </div>
                </div>

                {/* Footer Social Media Links Grid */}
                <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-800">Footer Social Media Links</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {SOCIAL_PLATFORMS.map((platform) => {
                            const value = links[platform.key] || "";
                            const resolvedUrl = normalizeSocialUrl(platform.key, value);

                            return (
                                <div
                                    key={platform.key}
                                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2"
                                >
                                    <div className="flex items-center justify-between">
                                        <label
                                            htmlFor={`social-${platform.key}`}
                                            className="text-sm font-semibold text-slate-800 flex items-center gap-2"
                                        >
                                            <span className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center">
                                                <SocialPlatformIcon platform={platform.key} className="w-3.5 h-3.5" />
                                            </span>
                                            {platform.label}
                                        </label>
                                        <div className="flex items-center gap-1.5">
                                            {resolvedUrl && (
                                                <a
                                                    href={resolvedUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-xs text-teal-600 hover:text-teal-700 inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-teal-50"
                                                    title={`Test ${platform.label} link`}
                                                >
                                                    <ExternalLink className="w-3 h-3" /> Test
                                                </a>
                                            )}
                                            {value && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleChange(platform.key, "")}
                                                    className="text-xs text-slate-400 hover:text-red-600 inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-red-50 transition-colors"
                                                    title={`Clear ${platform.label}`}
                                                >
                                                    <Trash2 className="w-3 h-3" /> Clear
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <input
                                        id={`social-${platform.key}`}
                                        type="text"
                                        value={value}
                                        onChange={(e) => handleChange(platform.key, e.target.value)}
                                        placeholder={platform.placeholder}
                                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                                    />

                                    {platform.helper && (
                                        <p className="text-[11px] text-slate-500">{platform.helper}</p>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Live Footer Preview */}
                <div className="p-4 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Footer Icon Preview
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                            {activePlatforms.length > 0
                                ? "These icons will appear in the website footer."
                                : "No footer links added yet — footer social row is currently hidden."}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {activePlatforms.map((platform) => (
                            <a
                                key={platform.key}
                                href={normalizeSocialUrl(platform.key, links[platform.key])}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={platform.label}
                                title={platform.label}
                                className={`w-9 h-9 rounded-full border border-white/15 bg-white/5 flex items-center justify-center text-white/80 transition-all ${platform.hoverClass}`}
                            >
                                <SocialPlatformIcon platform={platform.key} className="w-4 h-4" />
                            </a>
                        ))}
                    </div>
                </div>

                <div className="flex justify-end">
                    <Button type="submit" disabled={isSaving} className="gap-2 font-semibold">
                        {isSaving ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" /> Saving Settings...
                            </>
                        ) : (
                            <>
                                <Save className="h-4 w-4" /> Save Social &amp; WhatsApp Settings
                            </>
                        )}
                    </Button>
                </div>
            </form>
        </Card>
    );
}
