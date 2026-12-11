import { loadPricingPageData } from "@/lib/pricing-page";
import PricingClient from "./PricingClient";

export const dynamic = "force-dynamic";

interface PricingPageProps {
    searchParams: Promise<{
        board?: string;
        mode?: string;
    }>;
}

export default async function PricingPage({ searchParams }: PricingPageProps) {
    const resolvedParams = await searchParams;
    const initialBoard = resolvedParams?.board?.toUpperCase() === "IGCSE" ? "IGCSE" : "ICSE";
    const { userSubscriptions, rates } = await loadPricingPageData();

    return (
        <PricingClient
            userSubscriptions={userSubscriptions}
            rates={rates}
            initialBoard={initialBoard}
        />
    );
}
