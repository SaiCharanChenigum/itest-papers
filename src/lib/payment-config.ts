export const PAYMENT_DISABLED_MESSAGE =
    "Online payments are temporarily unavailable. Please try again later.";

/**
 * Server-side check for whether online Razorpay payments are enabled via .env (PAYMENT_SERVICE).
 */
export function isPaymentServiceEnabled(): boolean {
    const raw = process.env.PAYMENT_SERVICE;
    if (raw === undefined || raw === "") {
        return true;
    }
    return raw.trim().toLowerCase() === "true";
}
