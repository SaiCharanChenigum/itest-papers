import type { SocialLinks } from "@/lib/social-config";

export interface SocialPlatformMeta {
    key: keyof SocialLinks;
    label: string;
    placeholder: string;
    helper?: string;
    hoverClass: string;
}

export const SOCIAL_PLATFORMS: SocialPlatformMeta[] = [
    {
        key: "whatsapp",
        label: "WhatsApp",
        placeholder: "https://wa.me/919876543210 or +91 9876543210",
        helper: "Enter a full wa.me link or just a phone number with country code.",
        hoverClass: "hover:bg-emerald-500/20 hover:text-emerald-400 hover:border-emerald-500/40",
    },
    {
        key: "instagram",
        label: "Instagram",
        placeholder: "https://instagram.com/itestpapers",
        hoverClass: "hover:bg-pink-500/20 hover:text-pink-400 hover:border-pink-500/40",
    },
    {
        key: "youtube",
        label: "YouTube",
        placeholder: "https://youtube.com/@itestpapers",
        hoverClass: "hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/40",
    },
    {
        key: "x",
        label: "X (Twitter)",
        placeholder: "https://x.com/itestpapers",
        hoverClass: "hover:bg-slate-500/30 hover:text-white hover:border-slate-400/40",
    },
    {
        key: "facebook",
        label: "Facebook",
        placeholder: "https://facebook.com/itestpapers",
        hoverClass: "hover:bg-blue-500/20 hover:text-blue-400 hover:border-blue-500/40",
    },
    {
        key: "linkedin",
        label: "LinkedIn",
        placeholder: "https://linkedin.com/company/itestpapers",
        hoverClass: "hover:bg-sky-500/20 hover:text-sky-400 hover:border-sky-500/40",
    },
    {
        key: "telegram",
        label: "Telegram",
        placeholder: "https://t.me/itestpapers",
        hoverClass: "hover:bg-cyan-500/20 hover:text-cyan-400 hover:border-cyan-500/40",
    },
];

export function SocialPlatformIcon({
    platform,
    className = "w-4 h-4",
}: {
    platform: keyof SocialLinks;
    className?: string;
}) {
    switch (platform) {
        case "whatsapp":
            return (
                <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
                    <path d="M12.03 2C6.51 2 2.04 6.47 2.04 11.99c0 1.76.46 3.48 1.33 4.99L2 22l5.15-1.35a9.95 9.95 0 0 0 4.88 1.27h.01c5.52 0 9.99-4.47 9.99-9.99C22.03 6.47 17.55 2 12.03 2Zm5.81 14.16c-.24.69-1.42 1.32-1.96 1.4-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.37-.14-.19-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.58.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.41.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.7-.17 1.39Z" />
                </svg>
            );
        case "instagram":
            return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
            );
        case "youtube":
            return (
                <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
                    <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81ZM9.55 15.57V8.43L15.82 12l-6.27 3.57Z" />
                </svg>
            );
        case "x":
            return (
                <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
            );
        case "facebook":
            return (
                <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
                    <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.13 8.44 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.19 2.24.19v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.77l-.44 2.89h-2.33v6.99C18.34 21.13 22 16.99 22 12Z" />
                </svg>
            );
        case "linkedin":
            return (
                <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
                </svg>
            );
        case "telegram":
            return (
                <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2Zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69.01-.03.01-.14-.07-.2-.08-.06-.19-.04-.27-.02-.12.03-1.99 1.27-5.62 3.72-.53.36-1.01.54-1.44.53-.47-.01-1.38-.27-2.06-.49-.83-.27-1.49-.42-1.43-.88.03-.24.37-.49 1.02-.75 3.98-1.73 6.64-2.87 7.97-3.43 3.79-1.58 4.58-1.85 5.1-1.86.11 0 .37.03.53.16.14.11.18.26.2.37.02.11.04.35.02.53Z" />
                </svg>
            );
    }
}
