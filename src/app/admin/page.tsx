import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import OrderTable from "@/components/admin/OrderTable";
import SubscriptionTable from "@/components/admin/SubscriptionTable";
import { Package, Crown } from "lucide-react";
import ContentManagerClient from "./orders/ContentManagerClient";
import MaterialPreviewManager from "@/components/admin/MaterialPreviewManager";
import PricingRateManager from "@/components/admin/PricingRateManager";
import HeroImageManager from "@/components/admin/HeroImageManager";
import BannerStudio from "@/components/admin/BannerStudio";
import SocialLinksManager from "@/components/admin/SocialLinksManager";
import BlogManager from "@/components/admin/BlogManager";
import { getPricingRates } from "@/lib/pricing";
import { getHeroImageUrl } from "@/lib/hero";
import { getHomepageBanner } from "@/lib/banner";
import { getSocialLinks } from "@/lib/social";
import { getAllBlogPosts } from "@/lib/blog";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
    const session = await auth();

    // Security check: Only admins can view this page
    if (!session?.user?.id || session.user.role !== "ADMIN") {
        redirect("/dashboard");
    }

    // Fetch all orders from database
    const orders = await prisma.deliveryOrder.findMany({
        include: {
            user: {
                select: {
                    name: true,
                    email: true,
                    phone: true
                }
            },
            items: {
                include: {
                    chapter: {
                        select: { title: true }
                    }
                }
            }
        },
        orderBy: { createdAt: "desc" }
    });

    // Serialize orders for client-side use (handling date conversion)
    const serializedOrders = JSON.parse(JSON.stringify(orders));

    // Fetch all student subscriptions
    const subscriptions = await prisma.subscription.findMany({
        include: {
            user: {
                select: {
                    name: true,
                    email: true,
                    phone: true,
                },
            },
            payment: {
                select: {
                    razorpayPaymentId: true,
                    razorpayOrderId: true,
                },
            },
        },
        orderBy: { createdAt: "desc" },
    });
    const serializedSubscriptions = JSON.parse(JSON.stringify(subscriptions));

    // Fetch subjects and content for management
    const subjects = await prisma.subject.findMany({
        include: {
            chapters: {
                include: {
                    contents: {
                        orderBy: { order: "asc" }
                    }
                },
                orderBy: { order: "asc" }
            }
        },
        orderBy: { class: "asc" }
    });

    // Ensure slots, board, and content prices are loaded from the database directly
    let slotsMap = new Map<string, string[]>();
    let boardMap = new Map<string, string>();
    let contentPriceMap = new Map<string, number | null>();
    try {
        const subjectMetadataRows = await prisma.$queryRawUnsafe<Array<{ id: string, slots: string[] | null, board: string | null }>>(
            'SELECT id, slots, board FROM "Subject"'
        );
        slotsMap = new Map(subjectMetadataRows.map(r => [r.id, r.slots || ['NOTES', 'TEST_PAPER']]));
        boardMap = new Map(subjectMetadataRows.map(r => [r.id, r.board || 'ICSE']));

        const contentPriceRows = await prisma.$queryRawUnsafe<Array<{ id: string, price: number | null }>>(
            'SELECT id, price FROM "Content"'
        );
        contentPriceMap = new Map(contentPriceRows.map(r => [r.id, r.price !== null && r.price !== undefined ? Number(r.price) : null]));
    } catch (e) {
        console.error("Failed to fetch subject/content metadata via raw query:", e);
    }

    const subjectsWithSlots = subjects.map(s => ({
        ...s,
        board: boardMap.get(s.id) || 'ICSE',
        slots: slotsMap.get(s.id) || ['NOTES', 'TEST_PAPER'],
        chapters: s.chapters.map(ch => ({
            ...ch,
            contents: ch.contents.map(c => ({
                ...c,
                price: contentPriceMap.get(c.id) ?? null,
            })),
        })),
    }));

    // Fetch material previews for the homepage
    let initialPreviews: any[] = [];
    try {
        const previewRows = await prisma.$queryRawUnsafe<any[]>(
            'SELECT id, title, "imageUrl", width, height, "order", "createdAt", "updatedAt" FROM "MaterialPreview" ORDER BY "order" ASC, "createdAt" ASC'
        );
        initialPreviews = previewRows.map(r => ({
            ...r,
            createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : undefined,
            updatedAt: r.updatedAt ? new Date(r.updatedAt).toISOString() : undefined,
        }));
    } catch (e) {
        console.error("Failed to fetch material previews via raw query:", e);
    }

    // Fetch dynamic pricing rates
    const initialRates = await getPricingRates();

    // Fetch dynamic hero image
    const initialHeroImage = await getHeroImageUrl();

    // Fetch dynamic homepage banner
    const initialBanner = await getHomepageBanner();

    // Fetch footer social links
    const initialSocialLinks = await getSocialLinks();

    // Fetch all blog posts
    const initialBlogPosts = await getAllBlogPosts({ publishedOnly: false });

    return (
        <div className="space-y-12 pb-16">
            {/* Orders Section */}
            <section id="orders" className="space-y-6 scroll-mt-24">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-3 text-slate-900">
                            <Package className="h-7 w-7 text-teal-600" /> Delivery Orders
                        </h1>
                        <p className="text-slate-500 mt-1 text-sm sm:text-base">
                            Manage all physical paper deliveries and track customer orders in real-time.
                        </p>
                    </div>
                    <div className="bg-teal-50 border border-teal-200 px-4 py-2 rounded-full">
                        <span className="text-sm font-semibold text-teal-800">{orders.length} Total Orders</span>
                    </div>
                </div>

                <OrderTable initialOrders={serializedOrders} />
            </section>

            {/* Student Subscriptions & 1-Year Expiries Section */}
            <section id="subscriptions" className="space-y-6 scroll-mt-24">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-bold flex items-center gap-3 text-slate-900">
                            <Crown className="h-7 w-7 text-amber-500" /> Student Subscriptions
                        </h2>
                        <p className="text-slate-500 mt-1 text-sm sm:text-base">
                            Track student premium plans, 1-year expiry timelines, and active access privileges.
                        </p>
                    </div>
                    <div className="bg-amber-50 border border-amber-200 px-4 py-2 rounded-full">
                        <span className="text-sm font-semibold text-amber-800">
                            {serializedSubscriptions.length} Total Subscriptions
                        </span>
                    </div>
                </div>

                <SubscriptionTable initialSubscriptions={serializedSubscriptions} />
            </section>

            {/* Subscription Pricing Rates Section */}
            <section id="pricing-rates" className="scroll-mt-24">
                <PricingRateManager initialRates={initialRates} />
            </section>

            {/* Homepage Hero Image Section */}
            <section id="hero-image" className="scroll-mt-24">
                <HeroImageManager initialHeroImage={initialHeroImage} />
            </section>

            {/* Homepage Custom Canvas Banner Section */}
            <section id="homepage-banner" className="scroll-mt-24">
                <BannerStudio initialBanner={initialBanner} />
            </section>

            {/* Homepage Material Previews Section */}
            <section id="preview-materials" className="scroll-mt-24">
                <MaterialPreviewManager initialPreviews={initialPreviews} />
            </section>

            {/* Curriculum & Content Management Section */}
            <section id="content-manager" className="scroll-mt-24">
                <ContentManagerClient initialSubjects={subjectsWithSlots} />
            </section>

            {/* Blog Management Section */}
            <section id="blogs" className="scroll-mt-24">
                <BlogManager initialPosts={initialBlogPosts} />
            </section>

            {/* Footer Social Media Links Section */}
            <section id="social-links" className="scroll-mt-24">
                <SocialLinksManager initialLinks={initialSocialLinks} />
            </section>
        </div>
    );
}

