"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Badge } from "@/components/ui/Badge";
import {
    IndianRupee,
    Save,
    Loader2,
    CheckCircle2,
    AlertCircle,
    X,
    GraduationCap,
    Layers,
    Globe,
    Printer,
} from "lucide-react";
import { PricingRates, DEFAULT_PRICING_RATES } from "@/lib/pricing-config";

interface PricingRateManagerProps {
    initialRates?: PricingRates;
}

export default function PricingRateManager({
    initialRates = DEFAULT_PRICING_RATES,
}: PricingRateManagerProps) {
    const [rates, setRates] = useState<PricingRates>({
        ...DEFAULT_PRICING_RATES,
        ...initialRates,
    });
    const [isSaving, setIsSaving] = useState(false);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const handleRateChange = (planKey: keyof PricingRates, value: string) => {
        const num = parseFloat(value);
        setRates((prev) => ({
            ...prev,
            [planKey]: isNaN(num) ? 0 : num,
        }));
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setSuccessMessage(null);
        setErrorMessage(null);

        const hasNegative = Object.values(rates).some((v) => v < 0);
        if (hasNegative) {
            setErrorMessage("Rates cannot be negative.");
            setIsSaving(false);
            return;
        }

        try {
            const res = await fetch("/api/admin/pricing", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ rates }),
            });

            if (!res.ok) {
                const text = await res.text();
                throw new Error(text || "Failed to update pricing rates");
            }

            const data = await res.json();
            if (data.rates) {
                setRates(data.rates);
            }
            setSuccessMessage(
                "All pricing rates updated successfully! New rates are now active on the website and checkout."
            );
        } catch (err: any) {
            console.error("Save pricing error:", err);
            setErrorMessage(err.message || "Failed to save pricing rates");
        } finally {
            setIsSaving(false);
        }
    };

    const renderRateInput = (id: string, label: string, planKey: keyof PricingRates) => (
        <div className="space-y-1.5">
            <Label htmlFor={id} className="text-xs font-semibold text-foreground">
                {label}
            </Label>
            <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">
                    ₹
                </span>
                <Input
                    id={id}
                    type="number"
                    min="0"
                    step="1"
                    className="pl-7 text-base font-bold"
                    value={rates[planKey]}
                    onChange={(e) => handleRateChange(planKey, e.target.value)}
                    required
                />
            </div>
        </div>
    );

    return (
        <Card className="p-6 border border-border shadow-xs bg-card" id="pricing-rates">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
                            <IndianRupee className="h-5 w-5 text-primary" />
                            Subscription &amp; Topic Pricing Rates
                        </h2>
                        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                            Live on Site
                        </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                        Configure separate Biology &amp; Chemistry plans, class packages, and IGCSE rates. (Individual topic prices are configured per PDF inside Curriculum Content.)
                    </p>
                </div>
            </div>

            {successMessage && (
                <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between animate-in fade-in">
                    <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>{successMessage}</span>
                    </div>
                    <button
                        onClick={() => setSuccessMessage(null)}
                        className="text-emerald-600 hover:text-emerald-800"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            )}

            {errorMessage && (
                <div className="mt-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm flex items-center justify-between animate-in fade-in">
                    <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{errorMessage}</span>
                    </div>
                    <button
                        onClick={() => setErrorMessage(null)}
                        className="text-destructive hover:opacity-80"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            )}

            <form onSubmit={handleSave} className="mt-6 space-y-6">
                {/* 1. ICSE Separate Biology & Chemistry Plans */}
                <div className="p-5 rounded-2xl bg-muted/30 border border-border space-y-4">
                    <div className="flex items-center gap-2">
                        <GraduationCap className="h-4 w-4 text-primary" />
                        <h3 className="font-bold text-sm uppercase tracking-wider text-slate-700">
                            ICSE Separate Subject Plans (1-Year)
                        </h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {renderRateInput("rate-c9-bio", "Class 9 Biology (₹)", "CLASS_9_BIOLOGY")}
                        {renderRateInput("rate-c9-chem", "Class 9 Chemistry (₹)", "CLASS_9_CHEMISTRY")}
                        {renderRateInput("rate-c10-bio", "Class 10 Biology (₹)", "CLASS_10_BIOLOGY")}
                        {renderRateInput("rate-c10-chem", "Class 10 Chemistry (₹)", "CLASS_10_CHEMISTRY")}
                    </div>
                </div>

                {/* 3. ICSE Full Class & Combo */}
                <div className="p-5 rounded-2xl bg-muted/30 border border-border space-y-4">
                    <div className="flex items-center gap-2">
                        <Layers className="h-4 w-4 text-primary" />
                        <h3 className="font-bold text-sm uppercase tracking-wider text-slate-700">
                            ICSE Full Class &amp; Combo Plans
                        </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {renderRateInput("rate-class-9", "Class 9 Full (Bio & Chem) (₹)", "CLASS_9_FULL")}
                        {renderRateInput("rate-class-10", "Class 10 Full (Bio & Chem) (₹)", "CLASS_10_FULL")}
                        {renderRateInput("rate-combo", "All Access Combo (9 + 10) (₹)", "ALL_ACCESS")}
                    </div>
                </div>

                {/* 4. IGCSE Pricing */}
                <div className="p-5 rounded-2xl bg-blue-50/40 border border-blue-200 space-y-4">
                    <div className="flex items-center gap-2">
                        <Globe className="h-4 w-4 text-blue-600" />
                        <h3 className="font-bold text-sm uppercase tracking-wider text-blue-800">
                            IGCSE Curriculum Pricing
                        </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {renderRateInput("rate-igcse-bio", "IGCSE Biology (₹)", "IGCSE_BIOLOGY")}
                        {renderRateInput("rate-igcse-chem", "IGCSE Chemistry (₹)", "IGCSE_CHEMISTRY")}
                        {renderRateInput("rate-igcse-full", "IGCSE Full (Bio & Chem) (₹)", "IGCSE_FULL")}
                    </div>
                </div>

                {/* 4. Printed Copy (Physical Booklet) Rates */}
                <div className="p-5 rounded-2xl bg-teal-50/50 border border-teal-200 space-y-4">
                    <div className="flex items-center gap-2">
                        <Printer className="h-4 w-4 text-teal-700" />
                        <h3 className="font-bold text-sm uppercase tracking-wider text-teal-800">
                            Printed Copy (Physical Booklet) Rates
                        </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {renderRateInput("rate-printed-standard", "Standard Rate (Regular / Free Users) (₹)", "PRINTED_COPY_STANDARD")}
                        {renderRateInput("rate-printed-unlocked", "Discounted Rate (Subscribers & Topic-Unlocked Users) (₹)", "PRINTED_COPY_UNLOCKED")}
                    </div>
                    <p className="text-xs text-slate-600">
                        Students with an active subscription or who unlocked that specific topic digitally automatically receive the discounted printed copy rate in Cart &amp; Checkout.
                    </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                    <Button type="submit" disabled={isSaving} className="gap-2 px-6">
                        {isSaving ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" /> Saving Rates...
                            </>
                        ) : (
                            <>
                                <Save className="h-4 w-4" /> Save All Rates
                            </>
                        )}
                    </Button>
                </div>
            </form>
        </Card>
    );
}
