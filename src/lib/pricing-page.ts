import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getPricingRates } from "@/lib/pricing";

export interface UserSubscriptionsState {
    class9: boolean;
    class10: boolean;
    combo: boolean;
    igcseFull: boolean;
    class9Bio: boolean;
    class9Chem: boolean;
    class10Bio: boolean;
    class10Chem: boolean;
    igcseBio: boolean;
    igcseChem: boolean;
    class9EndsAt: string | null;
    class10EndsAt: string | null;
    comboEndsAt: string | null;
    igcseFullEndsAt: string | null;
}

export async function loadPricingPageData() {
    const session = await auth();

    const userSubscriptions: UserSubscriptionsState = {
        class9: false,
        class10: false,
        combo: false,
        igcseFull: false,
        class9Bio: false,
        class9Chem: false,
        class10Bio: false,
        class10Chem: false,
        igcseBio: false,
        igcseChem: false,
        class9EndsAt: null,
        class10EndsAt: null,
        comboEndsAt: null,
        igcseFullEndsAt: null,
    };

    if (session?.user?.id) {
        const subs = await prisma.subscription.findMany({
            where: {
                userId: session.user.id,
                isActive: true,
                endsAt: { gt: new Date() },
            },
            select: {
                planName: true,
                planType: true,
                class: true,
                subjectId: true,
                endsAt: true,
            },
            orderBy: { endsAt: "desc" },
        });

        const subjectIds = subs
            .map((s) => s.subjectId)
            .filter((id): id is string => Boolean(id));

        const subjectMap = new Map<string, { name: string; class: number }>();
        if (subjectIds.length > 0) {
            const subjects = await prisma.subject.findMany({
                where: { id: { in: subjectIds } },
                select: { id: true, name: true, class: true },
            });
            for (const subj of subjects) {
                subjectMap.set(subj.id, { name: subj.name, class: subj.class });
            }
        }

        for (const sub of subs) {
            const endsAtIso = sub.endsAt.toISOString();
            if (sub.planType === "FULL_ACCESS") {
                if (sub.class === null) {
                    userSubscriptions.combo = true;
                    if (!userSubscriptions.comboEndsAt) userSubscriptions.comboEndsAt = endsAtIso;
                }
                if (sub.class === 9) {
                    userSubscriptions.class9 = true;
                    if (!userSubscriptions.class9EndsAt) userSubscriptions.class9EndsAt = endsAtIso;
                }
                if (sub.class === 10) {
                    userSubscriptions.class10 = true;
                    if (!userSubscriptions.class10EndsAt) userSubscriptions.class10EndsAt = endsAtIso;
                }
            } else if (sub.planType === "IGCSE_FULL") {
                userSubscriptions.igcseFull = true;
                if (!userSubscriptions.igcseFullEndsAt) userSubscriptions.igcseFullEndsAt = endsAtIso;
            } else if (sub.planType === "SUBJECT") {
                const lowerName = (sub.planName || "").toLowerCase();
                const linkedSubj = sub.subjectId ? subjectMap.get(sub.subjectId) : undefined;
                const subjName = (linkedSubj?.name || "").toLowerCase();
                const isBio = subjName.includes("bio") || lowerName.includes("bio");
                const isChem = subjName.includes("chem") || lowerName.includes("chem");

                if (lowerName.includes("igcse")) {
                    if (isBio) userSubscriptions.igcseBio = true;
                    if (isChem) userSubscriptions.igcseChem = true;
                } else if (sub.class === 9 || linkedSubj?.class === 9) {
                    if (isBio) userSubscriptions.class9Bio = true;
                    if (isChem) userSubscriptions.class9Chem = true;
                } else if (sub.class === 10 || linkedSubj?.class === 10) {
                    if (isBio) userSubscriptions.class10Bio = true;
                    if (isChem) userSubscriptions.class10Chem = true;
                }
            }
        }
    }

    const rates = await getPricingRates();
    return { userSubscriptions, rates };
}
