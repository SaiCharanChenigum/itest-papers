"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import {
    Check,
    ArrowRight,
    X,
    CheckCircle2,
    AlertCircle,
    BadgeCheck,
    FileText,
    Trash2,
    Lock,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { PricingRates, DEFAULT_PRICING_RATES } from "@/lib/pricing-config";
import type { UserSubscriptionsState } from "@/lib/pricing-page";
import { useUnlock } from "@/context/UnlockContext";
import { ensurePaymentServiceEnabled } from "@/lib/payment-client";
import { toast } from "sonner";

interface PricingClientProps {
    userSubscriptions: UserSubscriptionsState;
    rates?: PricingRates;
    initialBoard?: "ICSE" | "IGCSE";
}

const SubscribedBadge = ({ endsAt }: { endsAt?: string | null }) => {
    const formatted = endsAt
        ? new Date(endsAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
        : null;

    return (
        <div className="w-full flex flex-col items-center justify-center py-2 px-3 rounded-lg bg-secondary/10 text-secondary border border-secondary/20">
            <div className="flex items-center gap-1.5 font-semibold text-sm">
                <BadgeCheck className="h-4 w-4" />
                Subscribed
            </div>
            {formatted && (
                <span className="text-[11px] text-muted-foreground mt-0.5 font-medium">
                    Valid for 1 year (until {formatted})
                </span>
            )}
        </div>
    );
};

export default function PricingClient({
    userSubscriptions,
    rates,
    initialBoard = "ICSE",
}: PricingClientProps) {
    const { data: session } = useSession();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { selectedTopics, removeTopic, clearSelection } = useUnlock();

    const activeRates = rates || DEFAULT_PRICING_RATES;

    const [board, setBoard] = useState<"ICSE" | "IGCSE">(initialBoard);
    const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
    const [showClassModal, setShowClassModal] = useState(false);
    const [modalInfo, setModalInfo] = useState<{
        type: "success" | "error";
        message: string;
        redirectTo?: string;
    } | null>(null);

    const hasCustomSelection = selectedTopics.length > 0;
    const isCustomMode = searchParams.get("mode") === "custom" || hasCustomSelection;
    const customTotal = selectedTopics.reduce((sum, item) => sum + (item.price || 0), 0);
    const hasMissingTopicPrice = selectedTopics.some(
        (item) => item.price === null || item.price === undefined || Number(item.price) <= 0
    );

    const premiumPriceDisplay =
        activeRates.CLASS_9_FULL === activeRates.CLASS_10_FULL
            ? `₹${activeRates.CLASS_9_FULL}`
            : `₹${activeRates.CLASS_9_FULL} - ₹${activeRates.CLASS_10_FULL}`;

    const isPremiumFullySubscribed =
        userSubscriptions.combo || (userSubscriptions.class9 && userSubscriptions.class10);
    const isComboSubscribed = userSubscriptions.combo;

    const handleSubscribe = async (planKey: string | null, customContentIds?: string[]) => {
        if (!planKey) {
            router.push("/register");
            return;
        }

        if (planKey === "PREMIUM_SELECT") {
            setShowClassModal(true);
            return;
        }

        if (!session) {
            const redirectTarget = isCustomMode ? "/pricing?mode=custom" : "/pricing";
            router.push(`/login?redirect=${encodeURIComponent(redirectTarget)}`);
            return;
        }

        setLoadingPlan(planKey);
        try {
            const paymentEnabled = await ensurePaymentServiceEnabled();
            if (!paymentEnabled) {
                return;
            }

            const res = await fetch("/api/payment/create-order", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    planKey,
                    ...(planKey === "CUSTOM_TOPICS" ? { contentIds: customContentIds } : {}),
                }),
            });
            const data = await res.json();

            if (!data.success) {
                if (data.code === "PAYMENT_DISABLED") {
                    toast.error(data.error);
                    return;
                }
                throw new Error(data.error);
            }

            const firstTopic = selectedTopics[0];
            const firstTopicRedirect =
                firstTopic?.subjectSlug && firstTopic?.chapterId
                    ? `/${firstTopic.subjectSlug}/${firstTopic.chapterId}?tab=${encodeURIComponent(firstTopic.materialType)}`
                    : "/dashboard";

            const options = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                amount: data.data.amount,
                currency: data.data.currency,
                name: "iTestPapers",
                description:
                    planKey === "CUSTOM_TOPICS"
                        ? `Unlock ${customContentIds?.length || 1} Selected Topic(s)`
                        : "Subscription Payment",
                order_id: data.data.orderId,
                handler: async function (response: any) {
                    try {
                        const verifyRes = await fetch("/api/payment/verify", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                            }),
                        });
                        const verifyData = await verifyRes.json();

                        if (verifyData.success) {
                            if (planKey === "CUSTOM_TOPICS") {
                                clearSelection();
                            }
                            setModalInfo({
                                type: "success",
                                message:
                                    planKey === "CUSTOM_TOPICS"
                                        ? "Payment successful! Your selected topics are now unlocked for 1 full year."
                                        : "Payment successful! Your subscription is now active. Enjoy full access!",
                                redirectTo: planKey === "CUSTOM_TOPICS" ? firstTopicRedirect : "/dashboard",
                            });
                        } else {
                            setModalInfo({
                                type: "error",
                                message:
                                    "Payment verification failed. Please contact support if the amount was deducted.",
                            });
                        }
                    } catch {
                        setModalInfo({
                            type: "error",
                            message:
                                "An error occurred while verifying your payment. Please contact support.",
                        });
                    }
                },
                prefill: {
                    name: session.user?.name || "",
                    email: session.user?.email || "",
                },
                theme: { color: "#0f766e" },
            };

            const rzp = new (window as any).Razorpay(options);
            rzp.on("payment.failed", function (response: any) {
                setModalInfo({
                    type: "error",
                    message: `Payment Failed: ${response.error.description}`,
                });
            });
            rzp.open();
        } catch (error: any) {
            console.error("Payment initiation failed:", error);
            setModalInfo({
                type: "error",
                message: `Failed to start payment: ${error.message || "Unknown error"}`,
            });
        } finally {
            setLoadingPlan(null);
            setShowClassModal(false);
        }
    };

    const igcsePlans = [
        {
            planKey: "IGCSE_BIOLOGY",
            name: "IGCSE Biology",
            price: activeRates.IGCSE_BIOLOGY,
            period: "1 year access",
            popular: false,
            subscribed: userSubscriptions.igcseFull || userSubscriptions.igcseBio,
            features: [
                "All IGCSE Biology Chapters",
                "Revision Notes & Diagrams",
                "Past Paper Style Questions",
                "Downloadable PDFs",
            ],
        },
        {
            planKey: "IGCSE_FULL",
            name: "IGCSE Complete (Bio & Chem)",
            price: activeRates.IGCSE_FULL,
            period: "1 year / all IGCSE",
            popular: true,
            subscribed: userSubscriptions.igcseFull || (userSubscriptions.igcseBio && userSubscriptions.igcseChem),
            features: [
                "Full IGCSE Biology + Chemistry",
                "1 Full Year Unlimited Access",
                "All Test Papers & Notes",
                "Download Everything",
                "Priority Support",
            ],
        },
        {
            planKey: "IGCSE_CHEMISTRY",
            name: "IGCSE Chemistry",
            price: activeRates.IGCSE_CHEMISTRY,
            period: "1 year access",
            popular: false,
            subscribed: userSubscriptions.igcseFull || userSubscriptions.igcseChem,
            features: [
                "All IGCSE Chemistry Chapters",
                "Equations & Concept Notes",
                "Topic-wise Test Papers",
                "Downloadable PDFs",
            ],
        },
    ];

    return (
        <>
            <Script src="https://checkout.razorpay.com/v1/checkout.js" />

            {/* Payment Result Modal */}
            {modalInfo && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-background rounded-2xl shadow-2xl border border-border w-full max-w-sm p-8 flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-200">
                        {modalInfo.type === "success" ? (
                            <div className="w-16 h-16 rounded-full bg-secondary/10 flex items-center justify-center mb-5">
                                <CheckCircle2 className="w-9 h-9 text-secondary" />
                            </div>
                        ) : (
                            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-5">
                                <AlertCircle className="w-9 h-9 text-destructive" />
                            </div>
                        )}
                        <h2 className="text-xl font-bold mb-2">
                            {modalInfo.type === "success" ? "Payment Successful!" : "Payment Failed"}
                        </h2>
                        <p className="text-sm text-muted-foreground mb-8 leading-relaxed">{modalInfo.message}</p>
                        <Button
                            className="w-full"
                            onClick={() => {
                                const target = modalInfo.redirectTo || "/dashboard";
                                const isSuccess = modalInfo.type === "success";
                                setModalInfo(null);
                                if (isSuccess) router.push(target);
                            }}
                        >
                            {modalInfo.type === "success" ? "Continue Studying" : "OK"}
                        </Button>
                    </div>
                </div>
            )}

            {/* Class Selection Modal */}
            {showClassModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-background rounded-2xl shadow-xl max-w-sm w-full p-6 relative animate-in fade-in zoom-in-95 duration-200">
                        <button
                            onClick={() => setShowClassModal(false)}
                            className="absolute top-4 right-4 p-1 rounded-full hover:bg-muted text-muted-foreground transition-colors"
                        >
                            <X className="h-5 w-5" />
                        </button>

                        <h2 className="text-xl font-bold mb-2">Select Your Class</h2>
                        <p className="text-sm text-muted-foreground mb-6">
                            Select which class materials you would like to unlock.
                        </p>

                        <div className="space-y-3">
                            {userSubscriptions.class9 || userSubscriptions.combo ? (
                                <div className="w-full px-4 py-2.5 rounded-xl bg-secondary/10 border border-secondary/20">
                                    <div className="flex items-center justify-between">
                                        <span className="text-base font-medium">Class 9 (Bio &amp; Chem)</span>
                                        <span className="flex items-center gap-1.5 text-sm text-secondary font-semibold">
                                            <BadgeCheck className="h-4 w-4" /> Subscribed
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <Button
                                    variant="outline"
                                    className="w-full justify-between h-14 text-base"
                                    onClick={() => handleSubscribe("CLASS_9_FULL")}
                                    isLoading={loadingPlan === "CLASS_9_FULL"}
                                >
                                    <span>Class 9 (Bio &amp; Chem) — ₹{activeRates.CLASS_9_FULL}</span>
                                    {loadingPlan !== "CLASS_9_FULL" && (
                                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                                    )}
                                </Button>
                            )}

                            {userSubscriptions.class10 || userSubscriptions.combo ? (
                                <div className="w-full px-4 py-2.5 rounded-xl bg-secondary/10 border border-secondary/20">
                                    <div className="flex items-center justify-between">
                                        <span className="text-base font-medium">Class 10 (Bio &amp; Chem)</span>
                                        <span className="flex items-center gap-1.5 text-sm text-secondary font-semibold">
                                            <BadgeCheck className="h-4 w-4" /> Subscribed
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <Button
                                    variant="outline"
                                    className="w-full justify-between h-14 text-base"
                                    onClick={() => handleSubscribe("CLASS_10_FULL")}
                                    isLoading={loadingPlan === "CLASS_10_FULL"}
                                >
                                    <span>Class 10 (Bio &amp; Chem) — ₹{activeRates.CLASS_10_FULL}</span>
                                    {loadingPlan !== "CLASS_10_FULL" && (
                                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                                    )}
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <section className="section-padding">
                <div className="container-main">
                    <div className="text-center mb-8">
                        <h1 className="text-3xl sm:text-4xl font-bold mb-3">
                            {hasCustomSelection
                                ? "Unlock Your Selected Topics"
                                : board === "IGCSE"
                                    ? "IGCSE Pricing Plans"
                                    : "Choose Your Plan"}
                        </h1>
                        <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto">
                            {hasCustomSelection
                                ? "Pay only for the exact PDFs you selected, or upgrade to a full subject or class plan."
                                : "Start with a free chapter. Unlock individual topics, separate Biology/Chemistry plans, or full access."}
                        </p>

                        {/* Board Toggle (ICSE vs IGCSE) */}
                        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 mt-6">
                            <button
                                type="button"
                                onClick={() => setBoard("ICSE")}
                                className={`px-5 py-2 rounded-lg text-sm font-bold transition-all ${
                                    board === "ICSE"
                                        ? "bg-white text-slate-900 shadow-xs"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                ICSE (Class 9 &amp; 10)
                            </button>
                            <button
                                type="button"
                                onClick={() => setBoard("IGCSE")}
                                className={`px-5 py-2 rounded-lg text-sm font-bold transition-all ${
                                    board === "IGCSE"
                                        ? "bg-white text-slate-900 shadow-xs"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                IGCSE Curriculum
                            </button>
                        </div>
                    </div>

                    {/* Dynamic Selected Topics Card (replaces Free plan when user selected topics) */}
                    {hasCustomSelection && (
                        <div className="max-w-4xl mx-auto mb-10 rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-amber-50/70 via-white to-orange-50/40 p-6 shadow-md">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-amber-200/70">
                                <div>
                                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full mb-2">
                                        Custom Topic Unlock
                                    </div>
                                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                                        {selectedTopics.length} Selected Topic{selectedTopics.length === 1 ? "" : "s"}
                                    </h2>
                                    <p className="text-xs sm:text-sm text-slate-600">
                                        1 full year of online access &amp; downloads for your selected PDFs
                                    </p>
                                </div>

                                <div className="text-left sm:text-right">
                                    <span className="text-xs text-slate-500 block">Total Amount</span>
                                    <span className="text-3xl font-extrabold text-slate-900">₹{customTotal}</span>
                                </div>
                            </div>

                            <div className="py-4 space-y-2 max-h-64 overflow-y-auto">
                                {selectedTopics.map((item) => (
                                    <div
                                        key={item.contentId}
                                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-slate-200"
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <FileText className="w-4 h-4 text-amber-600 shrink-0" />
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold text-slate-900 truncate">
                                                    {item.chapterTitle} — {item.materialLabel}
                                                </p>
                                                <p className="text-xs text-slate-500 truncate">
                                                    {item.board || "ICSE"} Class {item.subjectClass} {item.subjectName}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <span className="text-sm font-bold text-slate-800">
                                                {item.price !== null && item.price !== undefined && Number(item.price) > 0
                                                    ? `₹${item.price}`
                                                    : "Price not found"}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => removeTopic(item.contentId)}
                                                className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                                aria-label={`Remove ${item.materialLabel}`}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="pt-4 border-t border-amber-200/70 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => router.back()}
                                        className="border-slate-300 text-slate-700"
                                    >
                                        Add Another Chapter
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={clearSelection}
                                        className="text-slate-500 hover:text-red-600"
                                    >
                                        Clear All
                                    </Button>
                                </div>

                                <Button
                                    type="button"
                                    size="lg"
                                    onClick={() => {
                                        if (hasMissingTopicPrice) {
                                            toast.error("Price not found for one or more selected topics.");
                                            return;
                                        }
                                        handleSubscribe(
                                            "CUSTOM_TOPICS",
                                            selectedTopics.map((t) => t.contentId)
                                        );
                                    }}
                                    isLoading={loadingPlan === "CUSTOM_TOPICS"}
                                    className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold border-0 shadow-lg"
                                >
                                    <Lock className="w-4 h-4 mr-2" />
                                    Unlock Selected (₹{customTotal})
                                    <ArrowRight className="w-4 h-4 ml-1.5" />
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Main Board Plans */}
                    {board === "ICSE" ? (
                            <div
                                className={`grid gap-6 max-w-4xl mx-auto ${
                                    hasCustomSelection ? "md:grid-cols-2 max-w-3xl" : "md:grid-cols-3"
                                }`}
                            >
                                {/* Free Plan — Hidden when student is in custom topic unlock mode */}
                                {!hasCustomSelection && (
                                    <div className="card-academic flex flex-col">
                                        <h3 className="font-bold text-lg mb-1">Free</h3>
                                        <div className="mb-6">
                                            <span className="text-4xl font-extrabold">₹0</span>
                                            <span className="text-sm text-muted-foreground ml-1">/ forever</span>
                                        </div>
                                        <ul className="space-y-3 mb-8 flex-1">
                                            {["1 Chapter Access", "Preview Notes", "Basic Support"].map((f) => (
                                                <li key={f} className="flex items-start gap-2 text-sm">
                                                    <Check className="h-4 w-4 text-secondary mt-0.5 shrink-0" />
                                                    <span>{f}</span>
                                                </li>
                                            ))}
                                        </ul>
                                        <Button
                                            variant="outline"
                                            size="lg"
                                            className="w-full"
                                            onClick={() => handleSubscribe(null)}
                                        >
                                            Get Started <ArrowRight className="ml-1.5 h-4 w-4" />
                                        </Button>
                                    </div>
                                )}

                                {/* Premium Plan */}
                                <div className="card-academic flex flex-col ring-2 ring-primary relative">
                                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-primary text-primary-foreground text-xs font-semibold rounded-full">
                                        Most Popular
                                    </span>
                                    <h3 className="font-bold text-lg mb-1">Premium (Full Class)</h3>
                                    <div className="mb-6">
                                        <span className="text-4xl font-extrabold">{premiumPriceDisplay}</span>
                                        <span className="text-sm text-muted-foreground ml-1">
                                            / 1 year / per class
                                        </span>
                                    </div>
                                    <ul className="space-y-3 mb-8 flex-1">
                                        {[
                                            "1 Full Year of Unlimited Access",
                                            "Full Class Access (Bio & Chem)",
                                            "All Test Papers",
                                            "Solutions & Answers",
                                            "Download PDFs",
                                            "Priority Support",
                                        ].map((f) => (
                                            <li key={f} className="flex items-start gap-2 text-sm">
                                                <Check className="h-4 w-4 text-secondary mt-0.5 shrink-0" />
                                                <span>{f}</span>
                                            </li>
                                        ))}
                                    </ul>
                                    {isPremiumFullySubscribed ? (
                                        <SubscribedBadge
                                            endsAt={
                                                userSubscriptions.comboEndsAt ||
                                                userSubscriptions.class9EndsAt ||
                                                userSubscriptions.class10EndsAt
                                            }
                                        />
                                    ) : (
                                        <Button
                                            size="lg"
                                            className="w-full"
                                            onClick={() => handleSubscribe("PREMIUM_SELECT")}
                                            disabled={loadingPlan !== null}
                                        >
                                            Select Class
                                        </Button>
                                    )}
                                </div>

                                {/* Combo Plan */}
                                <div className="card-academic flex flex-col">
                                    <h3 className="font-bold text-lg mb-1">Combo (Class 9 + 10)</h3>
                                    <div className="mb-6">
                                        <span className="text-4xl font-extrabold">₹{activeRates.ALL_ACCESS}</span>
                                        <span className="text-sm text-muted-foreground ml-1">
                                            / 1 year / all subjects
                                        </span>
                                    </div>
                                    <ul className="space-y-3 mb-8 flex-1">
                                        {[
                                            "1 Full Year of Unlimited Access",
                                            "Class 9 + 10 Access",
                                            "All Subjects Included",
                                            "All Test Papers",
                                            "Download Everything",
                                            "Priority Support",
                                        ].map((f) => (
                                            <li key={f} className="flex items-start gap-2 text-sm">
                                                <Check className="h-4 w-4 text-secondary mt-0.5 shrink-0" />
                                                <span>{f}</span>
                                            </li>
                                        ))}
                                    </ul>
                                    {isComboSubscribed ? (
                                        <SubscribedBadge endsAt={userSubscriptions.comboEndsAt} />
                                    ) : (
                                        <Button
                                            variant="outline"
                                            size="lg"
                                            className="w-full"
                                            onClick={() => handleSubscribe("ALL_ACCESS")}
                                            isLoading={loadingPlan === "ALL_ACCESS"}
                                        >
                                            {loadingPlan === "ALL_ACCESS" ? (
                                                "Processing..."
                                            ) : (
                                                <>
                                                    Get Combo <ArrowRight className="ml-1.5 h-4 w-4" />
                                                </>
                                            )}
                                        </Button>
                                    )}
                                </div>
                            </div>
                    ) : (
                        /* IGCSE Pricing Screen */
                        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                            {igcsePlans.map((plan) => (
                                <div
                                    key={plan.planKey}
                                    className={`card-academic flex flex-col ${
                                        plan.popular ? "ring-2 ring-primary relative" : ""
                                    }`}
                                >
                                    {plan.popular && (
                                        <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-primary text-primary-foreground text-xs font-semibold rounded-full">
                                            Best Value
                                        </span>
                                    )}
                                    <h3 className="font-bold text-lg mb-1">{plan.name}</h3>
                                    <div className="mb-6">
                                        <span className="text-4xl font-extrabold">₹{plan.price}</span>
                                        <span className="text-sm text-muted-foreground ml-1">/ {plan.period}</span>
                                    </div>
                                    <ul className="space-y-3 mb-8 flex-1">
                                        {plan.features.map((f) => (
                                            <li key={f} className="flex items-start gap-2 text-sm">
                                                <Check className="h-4 w-4 text-secondary mt-0.5 shrink-0" />
                                                <span>{f}</span>
                                            </li>
                                        ))}
                                    </ul>

                                    {plan.subscribed ? (
                                        <SubscribedBadge endsAt={userSubscriptions.igcseFullEndsAt} />
                                    ) : (
                                        <Button
                                            variant={plan.popular ? "default" : "outline"}
                                            size="lg"
                                            className="w-full"
                                            onClick={() => handleSubscribe(plan.planKey)}
                                            isLoading={loadingPlan === plan.planKey}
                                        >
                                            Unlock {plan.name.split(" ")[1] || "IGCSE"}{" "}
                                            <ArrowRight className="ml-1.5 h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>
        </>
    );
}
