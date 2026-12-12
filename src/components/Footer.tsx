"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SOCIAL_PLATFORMS, SocialPlatformIcon } from "@/components/SocialIcons";
import { DEFAULT_SOCIAL_LINKS, normalizeSocialUrl, type SocialLinks } from "@/lib/social-config";

const Footer = () => {
    const pathname = usePathname();
    const [socialLinks, setSocialLinks] = useState<SocialLinks>(DEFAULT_SOCIAL_LINKS);
    const isAdminPage = pathname?.startsWith("/admin");

    useEffect(() => {
        if (isAdminPage) return;

        let isMounted = true;
        fetch("/api/social-links", { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (isMounted && data?.links) {
                    setSocialLinks({ ...DEFAULT_SOCIAL_LINKS, ...data.links });
                }
            })
            .catch(() => {
                // Keep defaults on transient network error
            });

        return () => {
            isMounted = false;
        };
    }, [isAdminPage, pathname]);

    // Do not render public footer on admin pages
    if (isAdminPage) {
        return null;
    }

    const activeSocials = SOCIAL_PLATFORMS.map((platform) => ({
        ...platform,
        href: normalizeSocialUrl(platform.key, socialLinks[platform.key]),
    })).filter((item) => item.href.length > 0);

    return (
        <footer className="bg-foreground text-primary-foreground">
            <div className="container-main section-padding">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                    <div className="col-span-2 md:col-span-1">
                        <h3 className="text-lg font-bold mb-4 text-primary">itestpapers</h3>
                        <p className="text-sm text-primary-foreground/70 leading-relaxed">
                            ICSE Class 9 & 10 chapter-wise test papers, notes & study materials for Biology and Chemistry.
                        </p>

                        {activeSocials.length > 0 && (
                            <div className="mt-5">
                                <p className="text-xs font-semibold uppercase tracking-wider text-primary-foreground/50 mb-2.5">
                                    Connect With Us
                                </p>
                                <div className="flex flex-wrap items-center gap-2">
                                    {activeSocials.map((platform) => (
                                        <a
                                            key={platform.key}
                                            href={platform.href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={platform.label}
                                            title={platform.label}
                                            className={`w-9 h-9 rounded-full border border-primary-foreground/15 bg-primary-foreground/5 flex items-center justify-center text-primary-foreground/75 transition-all ${platform.hoverClass}`}
                                        >
                                            <SocialPlatformIcon platform={platform.key} className="w-4 h-4" />
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div>
                        <h4 className="font-semibold mb-3 text-sm uppercase tracking-wider text-primary-foreground/50">Subjects</h4>
                        <ul className="space-y-2 text-sm text-primary-foreground/70">
                            <li><Link href="/icse-class-9-biology" className="hover:text-primary-foreground transition-colors">Class 9 Biology (ICSE)</Link></li>
                            <li><Link href="/icse-class-9-chemistry" className="hover:text-primary-foreground transition-colors">Class 9 Chemistry (ICSE)</Link></li>
                            <li><Link href="/icse-class-10-biology" className="hover:text-primary-foreground transition-colors">Class 10 Biology (ICSE)</Link></li>
                            <li><Link href="/icse-class-10-chemistry" className="hover:text-primary-foreground transition-colors">Class 10 Chemistry (ICSE)</Link></li>
                            <li><Link href="/igcse" className="hover:text-primary-foreground transition-colors font-medium text-primary">IGCSE Materials</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="font-semibold mb-3 text-sm uppercase tracking-wider text-primary-foreground/50">Quick Links</h4>
                        <ul className="space-y-2 text-sm text-primary-foreground/70">
                            <li><Link href="/pricing" className="hover:text-primary-foreground transition-colors">Pricing</Link></li>
                            <li><Link href="/blog" className="hover:text-primary-foreground transition-colors">Blog</Link></li>
                            <li><Link href="/login" className="hover:text-primary-foreground transition-colors">Login</Link></li>
                            <li><Link href="/register" className="hover:text-primary-foreground transition-colors">Register</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="font-semibold mb-3 text-sm uppercase tracking-wider text-primary-foreground/50">Legal</h4>
                        <ul className="space-y-2 text-sm text-primary-foreground/70">
                            <li><Link href="/about" className="hover:text-primary-foreground transition-colors">About Us</Link></li>
                            <li><Link href="/contact" className="hover:text-primary-foreground transition-colors">Contact</Link></li>
                            <li><Link href="/privacy-policy" className="hover:text-primary-foreground transition-colors">Privacy Policy</Link></li>
                            <li><Link href="/terms" className="hover:text-primary-foreground transition-colors">Terms &amp; Conditions</Link></li>
                            <li><Link href="/refund-policy" className="hover:text-primary-foreground transition-colors">Refund Policy</Link></li>
                        </ul>
                    </div>
                </div>

                <div className="mt-12 pt-8 border-t border-primary-foreground/10 text-center text-sm text-primary-foreground/50">
                    © {new Date().getFullYear()} itestpapers.com — All rights reserved.
                </div>
            </div>
        </footer>
    );
};

export default Footer;
