import { NextResponse } from "next/server";
import { isPaymentServiceEnabled, PAYMENT_DISABLED_MESSAGE } from "@/lib/payment-config";

export const dynamic = "force-dynamic";

export async function GET() {
    const enabled = isPaymentServiceEnabled();
    return NextResponse.json(
        {
            enabled,
            message: enabled ? null : PAYMENT_DISABLED_MESSAGE,
        },
        {
            headers: {
                "Cache-Control": "no-store, max-age=0",
            },
        }
    );
}
