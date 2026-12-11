"use client";

import { toast } from "sonner";

const FALLBACK_DISABLED_MSG =
    "Online payments are temporarily unavailable. Please try again later.";

/**
 * Checks live server PAYMENT_SERVICE flag before initiating Razorpay checkout.
 * Shows a top-right (web) / top-center (mobile) error toast if disabled.
 */
export async function ensurePaymentServiceEnabled(): Promise<boolean> {
    try {
        const res = await fetch("/api/payment/status", { cache: "no-store" });
        if (!res.ok) return true;
        const data = await res.json();
        if (data?.enabled === false) {
            toast.error(data.message || FALLBACK_DISABLED_MSG, {
                duration: 5000,
            });
            return false;
        }
        return true;
    } catch {
        // Allow server-side API check to enforce if status endpoint fails transiently
        return true;
    }
}
