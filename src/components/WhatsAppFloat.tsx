"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { SocialPlatformIcon } from "@/components/SocialIcons";
import { buildWhatsAppChatUrl } from "@/lib/social-config";

export default function WhatsAppFloat() {
    const pathname = usePathname();
    const [chatUrl, setChatUrl] = useState("");
    const isAdminPage = pathname?.startsWith("/admin");

    useEffect(() => {
        if (isAdminPage) return;

        let isMounted = true;
        fetch("/api/social-links", { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (!isMounted || !data?.links) return;
                const url = buildWhatsAppChatUrl(
                    data.links.whatsappChatNumber || "",
                    data.links.whatsappChatMessage || ""
                );
                setChatUrl(url);
            })
            .catch(() => {
                // Ignore transient network errors
            });

        return () => {
            isMounted = false;
        };
    }, [isAdminPage, pathname]);

    if (isAdminPage || !chatUrl) {
        return null;
    }

    return (
        <a
            href={chatUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat with us on WhatsApp"
            title="Chat with us on WhatsApp"
            className="fixed bottom-5 right-5 z-40 group flex items-center justify-center w-[52px] h-[52px] hover:w-[160px] rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-lg shadow-emerald-950/20 hover:shadow-xl transition-all duration-300 ease-out overflow-hidden"
        >
            <SocialPlatformIcon platform="whatsapp" className="w-6 h-6 shrink-0" />
            <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 group-hover:max-w-[110px] group-hover:opacity-100 group-hover:ml-2.5 text-sm font-semibold transition-all duration-300 ease-out">
                Chat with us
            </span>
        </a>
    );
}
