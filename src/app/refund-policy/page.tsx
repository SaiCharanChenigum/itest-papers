import Link from "next/link";

export const metadata = {
    title: "Refund & Cancellation Policy | iTestPapers",
    description: "Refund and cancellation policy for iTestPapers digital subscriptions, topic unlocks, and physical printed booklets.",
};

export default function RefundPolicyPage() {
    return (
        <main className="min-h-screen bg-background">
            {/* Header */}
            <section className="bg-accent/30 py-16 md:py-24 border-b border-border">
                <div className="container-main px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
                    <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-4">Refund &amp; Cancellation Policy</h1>
                    <p className="text-muted-foreground">Last Updated: December 2026</p>
                </div>
            </section>

            {/* Content */}
            <section className="py-12 md:py-20">
                <div className="container-main px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-10">

                    <div className="space-y-3">
                        <h2 className="text-2xl font-bold text-foreground">1. Digital Subscriptions &amp; Single-Topic PDFs</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            Because digital study materials, notes, and test papers are accessible immediately upon payment, purchases of 1-year subscriptions and single-topic PDF unlocks are generally <strong>non-refundable</strong>.
                        </p>
                        <p className="text-muted-foreground leading-relaxed">
                            However, you are eligible for a full refund in the following cases:
                        </p>
                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground leading-relaxed">
                            <li><strong>Duplicate Payment:</strong> You were accidentally charged more than once for the same plan or topic.</li>
                            <li><strong>Failed Activation:</strong> Amount was debited from your bank/UPI account, but access was not activated on your iTestPapers account within 24 hours.</li>
                        </ul>
                    </div>

                    <div className="space-y-3">
                        <h2 className="text-2xl font-bold text-foreground">2. Physical Printed Booklets</h2>
                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground leading-relaxed">
                            <li><strong>Before Dispatch:</strong> You may request cancellation of a physical booklet order before it is marked as <strong>Shipped</strong> by emailing us with your Order ID.</li>
                            <li><strong>Damaged, Defective, or Wrong Item:</strong> If you receive a damaged, misprinted, or incorrect booklet, please contact us within <strong>7 days of delivery</strong> with clear photos of the package and booklet. We will arrange a free replacement or a full refund.</li>
                            <li>Orders cannot be cancelled or returned once delivered in good condition.</li>
                        </ul>
                    </div>

                    <div className="space-y-3">
                        <h2 className="text-2xl font-bold text-foreground">3. How to Request a Refund</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            To request an eligible refund or cancellation, email{" "}
                            <a href="mailto:itestpapers@gmail.com" className="text-primary hover:underline font-medium">
                                itestpapers@gmail.com
                            </a>{" "}
                            from your registered email address with:
                        </p>
                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground leading-relaxed">
                            <li>Your registered name and email/phone number</li>
                            <li>Order Number (e.g. <code>ORD-...</code>) or Razorpay Payment ID (e.g. <code>pay_...</code>)</li>
                            <li>Reason for the request (and photos if reporting a damaged physical booklet)</li>
                        </ul>
                    </div>

                    <div className="space-y-3">
                        <h2 className="text-2xl font-bold text-foreground">4. Refund Processing Timeline</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            Once your refund request is verified and approved, the refund is initiated through <strong>Razorpay</strong> and credited back to your original payment method (UPI, card, or net banking) within <strong>5–7 business days</strong>, depending on your bank&apos;s processing time.
                        </p>
                        <p className="text-sm text-muted-foreground pt-2">
                            See also our{" "}
                            <Link href="/terms" className="text-primary hover:underline font-medium">Terms &amp; Conditions</Link>{" "}
                            and{" "}
                            <Link href="/privacy-policy" className="text-primary hover:underline font-medium">Privacy Policy</Link>.
                        </p>
                    </div>

                </div>
            </section>
        </main>
    );
}
