export interface PricingRates {
    SINGLE_TOPIC: number;
    CLASS_9_BIOLOGY: number;
    CLASS_9_CHEMISTRY: number;
    CLASS_10_BIOLOGY: number;
    CLASS_10_CHEMISTRY: number;
    CLASS_9_FULL: number;
    CLASS_10_FULL: number;
    ALL_ACCESS: number;
    IGCSE_BIOLOGY: number;
    IGCSE_CHEMISTRY: number;
    IGCSE_FULL: number;
    PRINTED_COPY_STANDARD: number;
    PRINTED_COPY_UNLOCKED: number;
}

export const DEFAULT_PRICING_RATES: PricingRates = {
    SINGLE_TOPIC: 49,
    CLASS_9_BIOLOGY: 199,
    CLASS_9_CHEMISTRY: 199,
    CLASS_10_BIOLOGY: 199,
    CLASS_10_CHEMISTRY: 199,
    CLASS_9_FULL: 299,
    CLASS_10_FULL: 299,
    ALL_ACCESS: 499,
    IGCSE_BIOLOGY: 299,
    IGCSE_CHEMISTRY: 299,
    IGCSE_FULL: 499,
    PRINTED_COPY_STANDARD: 99,
    PRINTED_COPY_UNLOCKED: 79,
};

export const PLAN_LABELS: Record<keyof PricingRates, string> = {
    SINGLE_TOPIC: "Single Topic / PDF Unlock",
    CLASS_9_BIOLOGY: "ICSE Class 9 Biology",
    CLASS_9_CHEMISTRY: "ICSE Class 9 Chemistry",
    CLASS_10_BIOLOGY: "ICSE Class 10 Biology",
    CLASS_10_CHEMISTRY: "ICSE Class 10 Chemistry",
    CLASS_9_FULL: "ICSE Class 9 Full (Bio & Chem)",
    CLASS_10_FULL: "ICSE Class 10 Full (Bio & Chem)",
    ALL_ACCESS: "ICSE All Access Combo (9 & 10)",
    IGCSE_BIOLOGY: "IGCSE Biology",
    IGCSE_CHEMISTRY: "IGCSE Chemistry",
    IGCSE_FULL: "IGCSE Full Access (Bio & Chem)",
    PRINTED_COPY_STANDARD: "Printed Copy (Standard Rate)",
    PRINTED_COPY_UNLOCKED: "Printed Copy (Subscriber / Unlocked Rate)",
};
