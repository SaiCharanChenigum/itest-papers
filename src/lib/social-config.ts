export interface SocialLinks {
    whatsapp: string;
    instagram: string;
    youtube: string;
    x: string;
    facebook: string;
    linkedin: string;
    telegram: string;
    whatsappChatNumber: string;
    whatsappChatMessage: string;
}

export const DEFAULT_SOCIAL_LINKS: SocialLinks = {
    whatsapp: "",
    instagram: "",
    youtube: "",
    x: "",
    facebook: "",
    linkedin: "",
    telegram: "",
    whatsappChatNumber: "",
    whatsappChatMessage: "",
};

/**
 * Normalize a social link or WhatsApp phone number into a valid URL.
 * Returns empty string if input is blank.
 */
export function normalizeSocialUrl(platform: keyof SocialLinks, rawValue: string): string {
    if (platform === "whatsappChatMessage") {
        return (rawValue || "").trim();
    }

    const trimmed = (rawValue || "").trim();
    if (!trimmed) return "";

    if (platform === "whatsapp" || platform === "whatsappChatNumber") {
        // If user entered a phone number (e.g. "+91 9876543210" or "9876543210"), convert to wa.me link
        if (!/^https?:\/\//i.test(trimmed) && !trimmed.includes("wa.me") && !trimmed.includes("whatsapp.com")) {
            const digits = trimmed.replace(/[^\d]/g, "");
            if (!digits) return "";
            return `https://wa.me/${digits}`;
        }
    }

    if (/^https?:\/\//i.test(trimmed)) {
        return trimmed;
    }

    return `https://${trimmed}`;
}

/**
 * Build the final WhatsApp chat redirect URL with an optional pre-filled message.
 */
export function buildWhatsAppChatUrl(numberOrUrl: string, message?: string): string {
    const baseUrl = normalizeSocialUrl("whatsappChatNumber", numberOrUrl);
    if (!baseUrl) return "";

    const cleanMsg = (message || "").trim();
    if (!cleanMsg) return baseUrl;

    const separator = baseUrl.includes("?") ? "&" : "?";
    return `${baseUrl}${separator}text=${encodeURIComponent(cleanMsg)}`;
}
