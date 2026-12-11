import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/db"
import { createRazorpayOrder, SUBSCRIPTION_PLANS } from "@/lib/razorpay"
import { getPricingRates } from "@/lib/pricing"
import { ensureTopicUnlockTables, getUserUnlockedContentIds } from "@/lib/topic-unlocks"
import { isPaymentServiceEnabled, PAYMENT_DISABLED_MESSAGE } from "@/lib/payment-config"

/**
 * POST /api/payment/create-order  
 * Create a Razorpay order for subscription or custom topic unlock purchase
 */
export async function POST(request: NextRequest) {
    try {
        if (!isPaymentServiceEnabled()) {
            return NextResponse.json(
                { success: false, code: "PAYMENT_DISABLED", error: PAYMENT_DISABLED_MESSAGE },
                { status: 403 }
            )
        }

        const session = await auth()

        if (!session?.user?.id) {
            return NextResponse.json(
                { success: false, error: "Authentication required" },
                { status: 401 }
            )
        }

        const body = await request.json()
        const { planKey, subjectId, contentIds } = body
        const rates = await getPricingRates()

        // 1. Custom Single/Multi-Topic Unlock Flow
        if (planKey === "CUSTOM_TOPICS") {
            if (!Array.isArray(contentIds) || contentIds.length === 0) {
                return NextResponse.json(
                    { success: false, error: "Please select at least one topic to unlock" },
                    { status: 400 }
                )
            }

            await ensureTopicUnlockTables()
            const uniqueIds = Array.from(new Set(contentIds.filter((id) => typeof id === "string" && id.trim().length > 0)))

            // Exclude topics already unlocked by this user
            const alreadyUnlocked = await getUserUnlockedContentIds(session.user.id)
            const pendingIds = uniqueIds.filter((id) => !alreadyUnlocked.has(id))

            if (pendingIds.length === 0) {
                return NextResponse.json(
                    { success: false, error: "All selected topics are already unlocked on your account." },
                    { status: 400 }
                )
            }

            const validContents = await prisma.$queryRawUnsafe<Array<{ id: string; title: string; price: number | null }>>(
                'SELECT id, title, price FROM "Content" WHERE id = ANY($1::text[])',
                pendingIds
            )

            if (validContents.length === 0) {
                return NextResponse.json(
                    { success: false, error: "Selected topics could not be found." },
                    { status: 400 }
                )
            }

            const missingPrice = validContents.find((c) => c.price === null || c.price === undefined || Number(c.price) <= 0)
            if (missingPrice) {
                return NextResponse.json(
                    { success: false, error: `Price not found for "${missingPrice.title}".` },
                    { status: 400 }
                )
            }

            const validIds = validContents.map((c) => c.id)
            const amount = validContents.reduce((sum, c) => sum + Number(c.price), 0)
            const planName = validIds.length === 1
                ? `Single Topic: ${validContents[0].title}`
                : `${validIds.length} Selected Topics Unlock`

            const razorpayOrder = await createRazorpayOrder(amount, planName, session.user.id)

            const payment = await prisma.payment.create({
                data: {
                    userId: session.user.id,
                    razorpayOrderId: razorpayOrder.id,
                    amount,
                    currency: "INR",
                    status: "PENDING",
                    planName,
                    planType: "TOPIC",
                    subjectId: null,
                    class: null
                }
            })

            await prisma.$executeRawUnsafe(
                'UPDATE "Payment" SET "topicIds" = $1::text[] WHERE id = $2',
                validIds,
                payment.id
            )

            return NextResponse.json({
                success: true,
                data: {
                    orderId: razorpayOrder.id,
                    amount: razorpayOrder.amount,
                    currency: razorpayOrder.currency,
                    paymentId: payment.id
                }
            })
        }

        // 2. Standard / Subject / IGCSE Subscription Plan Flow
        const plan = SUBSCRIPTION_PLANS[planKey as keyof typeof SUBSCRIPTION_PLANS]

        if (!plan) {
            return NextResponse.json(
                { success: false, error: "Invalid subscription plan" },
                { status: 400 }
            )
        }

        const amount = rates[planKey as keyof typeof rates] ?? plan.amount

        // Resolve subjectId automatically for SUBJECT plans if not explicitly passed
        let resolvedSubjectId: string | null = subjectId || null
        if (plan.planType === "SUBJECT" && !resolvedSubjectId && plan.subject) {
            const subjectRows = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
                plan.board === "IGCSE"
                    ? 'SELECT id FROM "Subject" WHERE UPPER(board) = \'IGCSE\' AND LOWER(name) = LOWER($1) AND "isActive" = true LIMIT 1'
                    : 'SELECT id FROM "Subject" WHERE UPPER(COALESCE(board, \'ICSE\')) = \'ICSE\' AND class = $1 AND LOWER(name) = LOWER($2) AND "isActive" = true LIMIT 1',
                ...(plan.board === "IGCSE" ? [plan.subject] : [plan.class, plan.subject])
            )
            if (subjectRows.length > 0) {
                resolvedSubjectId = subjectRows[0].id
            }
        }

        const effectivePlanType = planKey === "IGCSE_FULL" ? "IGCSE_FULL" : plan.planType

        const razorpayOrder = await createRazorpayOrder(
            amount,
            plan.name,
            session.user.id
        )

        const payment = await prisma.payment.create({
            data: {
                userId: session.user.id,
                razorpayOrderId: razorpayOrder.id,
                amount: amount,
                currency: "INR",
                status: "PENDING",
                planName: plan.name,
                planType: effectivePlanType,
                subjectId: plan.planType === "SUBJECT" ? resolvedSubjectId : null,
                class: plan.class
            }
        })

        return NextResponse.json({
            success: true,
            data: {
                orderId: razorpayOrder.id,
                amount: razorpayOrder.amount,
                currency: razorpayOrder.currency,
                paymentId: payment.id
            }
        })

    } catch (error) {
        console.error("Error creating payment order:", error)
        return NextResponse.json(
            { success: false, error: "Failed to create payment order" },
            { status: 500 }
        )
    }
}
