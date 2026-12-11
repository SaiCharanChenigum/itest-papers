import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/db"
import { verifyRazorpaySignature } from "@/lib/razorpay"
import { grantTopicUnlocks } from "@/lib/topic-unlocks"

/**
 * POST /api/payment/verify
 * Verify Razorpay payment and activate subscription
 */
export async function POST(request: NextRequest) {
    try {
        const session = await auth()

        if (!session?.user?.id) {
            return NextResponse.json(
                { success: false, error: "Authentication required" },
                { status: 401 }
            )
        }

        const body = await request.json()
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body

        // Verify signature
        const isValid = verifyRazorpaySignature(
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature
        )

        if (!isValid) {
            return NextResponse.json(
                { success: false, error: "Invalid payment signature" },
                { status: 400 }
            )
        }

        // Find the payment record
        const payment = await prisma.payment.findUnique({
            where: { razorpayOrderId: razorpay_order_id }
        })

        if (!payment) {
            return NextResponse.json(
                { success: false, error: "Payment record not found" },
                { status: 404 }
            )
        }

        if (payment.userId !== session.user.id) {
            return NextResponse.json(
                { success: false, error: "Unauthorized" },
                { status: 403 }
            )
        }

        // Update payment status
        await prisma.payment.update({
            where: { id: payment.id },
            data: {
                razorpayPaymentId: razorpay_payment_id,
                razorpaySignature: razorpay_signature,
                status: "SUCCESS"
            }
        })

        const startsAt = new Date()

        // If this was a custom topic unlock payment, grant 1-year access to each selected topic PDF
        // (Do not create a Subscription record for single-topic unlocks)
        if (payment.planType === "TOPIC") {
            try {
                const topicRows = await prisma.$queryRawUnsafe<Array<{ topicIds: string[] | null }>>(
                    'SELECT "topicIds" FROM "Payment" WHERE id = $1 LIMIT 1',
                    payment.id
                )
                const topicIds = topicRows[0]?.topicIds || []
                if (topicIds.length > 0) {
                    await grantTopicUnlocks(session.user.id, topicIds, payment.id)
                }
            } catch (topicErr) {
                console.error("Failed to grant topic unlocks after payment:", topicErr)
            }

            return NextResponse.json({
                success: true,
                data: {
                    topicUnlock: true,
                    startsAt,
                }
            })
        }

        // Check for an existing active subscription for this plan to support renewal
        const existingSub = await prisma.subscription.findFirst({
            where: {
                userId: session.user.id,
                isActive: true,
                endsAt: { gt: startsAt },
                planType: payment.planType,
                class: payment.class,
                subjectId: payment.subjectId
            },
            orderBy: { endsAt: "desc" }
        })

        // 1 full year from date of purchase (or +1 year from existing expiry date if renewing early)
        const baseDate = existingSub && existingSub.endsAt > startsAt ? new Date(existingSub.endsAt) : new Date(startsAt)
        const endsAt = new Date(baseDate)
        endsAt.setFullYear(endsAt.getFullYear() + 1)

        const subscription = await prisma.subscription.create({
            data: {
                userId: session.user.id,
                planName: payment.planName,
                planType: payment.planType,
                subjectId: payment.subjectId,
                class: payment.class,
                amount: payment.amount,
                startsAt,
                endsAt,
                isActive: true,
                paymentId: payment.id
            }
        })

        return NextResponse.json({
            success: true,
            data: {
                subscription: {
                    id: subscription.id,
                    planName: subscription.planName,
                    startsAt: subscription.startsAt,
                    endsAt: subscription.endsAt
                }
            }
        })

    } catch (error) {
        console.error("Error verifying payment:", error)
        return NextResponse.json(
            { success: false, error: "Failed to verify payment" },
            { status: 500 }
        )
    }
}
