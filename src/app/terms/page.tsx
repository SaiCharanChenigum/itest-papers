import Link from "next/link";

export const metadata = {
    title: "Terms & Conditions | iTestPapers",
    description: "Terms and conditions governing the use of iTestPapers digital study materials, subscriptions, and physical booklet orders.",
};

export default function TermsPage() {
    return (
        <main className="min-h-screen bg-background">
            {/* Header */}
            <section className="bg-accent/30 py-16 md:py-24 border-b border-border">
                <div className="container-main px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
                    <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-4">Terms &amp; Conditions</h1>
                    <p className="text-muted-foreground">Last Updated: December 2026</p>
                </div>
            </section>

            {/* Content */}
            <section className="py-12 md:py-20">
                <div className="container-main px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-10">

                    <div className="space-y-3">
                        <h2 className="text-2xl font-bold text-foreground">1. Acceptance of Terms</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            By accessing or using <strong>iTestPapers</strong> (itestpapers.com), creating an account, purchasing a subscription or individual topic PDF, or ordering printed study booklets, you agree to be bound by these Terms &amp; Conditions and our{" "}
                            <Link href="/privacy-policy" className="text-primary hover:underline font-medium">Privacy Policy</Link>.
                        </p>
                    </div>

                    <div className="space-y-3">
                        <h2 className="text-2xl font-bold text-foreground">2. User Accounts &amp; Acceptable Use</h2>
                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground leading-relaxed">
                            <li>You must provide accurate information (name, email address, valid phone number, and class details) during registration.</li>
                            <li>Your account is strictly for <strong>personal, non-commercial educational use</strong> by a single student. Account sharing is not permitted.</li>
                            <li>We reserve the right to suspend or block accounts that violate these terms, attempt unauthorized access, or redistribute our copyrighted study materials.</li>
                        </ul>
                    </div>

                    <div className="space-y-3">
                        <h2 className="text-2xl font-bold text-foreground">3. Digital Subscriptions &amp; Single-Topic Unlocks</h2>
                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground leading-relaxed">
                            <li><strong>Validity:</strong> Paid class/subject subscriptions (ICSE &amp; IGCSE) and single-topic PDF unlocks grant online viewing and download access for <strong>1 full year</strong> from the date of transaction.</li>
                            <li><strong>Free Previews:</strong> Selected topics marked as free by iTestPapers may be accessed without payment for preview purposes.</li>
                            <li><strong>Pricing Changes:</strong> iTestPapers may update subscription or topic pricing at any time; active paid access remains valid until its expiry date.</li>
                        </ul>
                    </div>

                    <div className="space-y-3">
                        <h2 className="text-2xl font-bold text-foreground">4. Physical Printed Booklets &amp; Shipping</h2>
                        <ul className="list-disc pl-6 space-y-2 text-muted-foreground leading-relaxed">
                            <li>Printed spiral-bound booklets are available for unlocked or free study materials and are shipped to the delivery address provided at checkout.</li>
                            <li>Standard shipping charges (₹60 per order) apply at checkout unless stated otherwise.</li>
                            <li>You are responsible for providing an accurate delivery address, pincode, and active phone number for courier coordination.</li>
                        </ul>
                    </div>

                    <div className="space-y-3">
                        <h2 className="text-2xl font-bold text-foreground">5. Payments</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            All online payments are processed securely in Indian Rupees (INR) through <strong>Razorpay</strong>. Cash on Delivery (COD) may be available for physical booklet orders where supported.
                        </p>
                    </div>

                    <div className="space-y-3">
                        <h2 className="text-2xl font-bold text-foreground">6. Intellectual Property</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            All notes, test papers, question banks, solutions, diagrams, and website content on iTestPapers are the intellectual property of iTestPapers. You may not copy, resell, upload to third-party sites, or distribute our PDFs or printed booklets commercially without prior written consent.
                        </p>
                    </div>

                    <div className="space-y-3">
                        <h2 className="text-2xl font-bold text-foreground">7. Refunds &amp; Cancellations</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            All refund and cancellation requests are governed by our{" "}
                            <Link href="/refund-policy" className="text-primary hover:underline font-medium">Refund Policy</Link>.
                        </p>
                    </div>

                    <div className="space-y-3">
                        <h2 className="text-2xl font-bold text-foreground">8. Contact Us</h2>
                        <p className="text-muted-foreground leading-relaxed">
                            If you have any questions about these Terms &amp; Conditions, please contact us at{" "}
                            <a href="mailto:itestpapers@gmail.com" className="text-primary hover:underline font-medium">
                                itestpapers@gmail.com
                            </a>.
                        </p>
                    </div>

                </div>
            </section>
        </main>
    );
}
