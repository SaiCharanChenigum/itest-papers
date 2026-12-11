import { loadPricingPageData } from "@/lib/pricing-page";
import PricingClient from "../PricingClient";

export const dynamic = "force-dynamic";

export default async function IgcsePricingPage() {
    const { userSubscriptions, rates } = await loadPricingPageData();

    return (
        <PricingClient
            userSubscriptions={userSubscriptions}
            rates={rates}
            initialBoard="IGCSE"
        />
    );
}
