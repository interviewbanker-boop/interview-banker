import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { navItems } from "@/lib/mockData";

export const metadata: Metadata = {
  title: "Terms of Service — InterviewBanker",
  description: "InterviewBanker Terms of Service — the agreement governing your use of our platform.",
};

export default function TermsPage() {
  return (
    <>
      <Header navItems={navItems} />
      <main className="pt-24 pb-16">
        <div className="container-page max-w-3xl">
          <h1 className="text-3xl font-bold text-foreground mb-2">Terms of Service</h1>
          <p className="text-sm text-muted-foreground mb-10">Last updated: July 1, 2026</p>

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 mb-10 text-sm text-blue-900">
            <strong>Key Takeaways:</strong> By using InterviewBanker, you agree to these terms. Payments are non-refundable after 30 days. Free plan includes mandatory ads. Data is retained for 5 years after account deletion per legal requirements. You retain ownership of your interview recordings and notes. Read the full terms below.
          </div>

          <div className="prose prose-gray max-w-none space-y-8 text-sm leading-relaxed">

            <section>
              <h2 className="text-xl font-semibold mb-3">1. Agreement to Terms</h2>
              <p>By accessing or using InterviewBanker (&quot;the Platform&quot;), you agree to be bound by these Terms of Service (&quot;Terms&quot;). If you do not agree to these Terms, you may not access or use the Platform. These Terms constitute a legally binding agreement between you and InterviewBanker.</p>
              <p className="mt-2">We reserve the right to modify these Terms at any time. Changes will be effective upon posting. Your continued use after changes constitutes acceptance. We will notify users of material changes via email.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">2. Use License</h2>
              <p>We grant you a limited, non-exclusive, non-transferable, revocable license to use the Platform for your personal interview preparation purposes.</p>
              <p className="mt-2 font-semibold">You may not:</p>
              <ul className="list-disc pl-5 space-y-1 mt-1">
                <li>Use the Platform for any illegal purpose</li>
                <li>Share, resell, or sublicense access to your account</li>
                <li>Reverse engineer, decompile, or extract the source code</li>
                <li>Use automated scripts, bots, or scraping tools</li>
                <li>Upload malicious code, viruses, or harmful content</li>
                <li>Interfere with or disrupt the Platform&apos;s operation</li>
                <li>Use the Platform to develop competing products</li>
                <li>Record or transcribe third parties without their consent</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">3. Intellectual Property</h2>
              <p><strong>Our Content:</strong> All Platform content including code, design, text, graphics, logos, quizzes, questions, and AI models are owned by InterviewBanker and protected by copyright and intellectual property laws.</p>
              <p className="mt-2"><strong>Your Content:</strong> You retain ownership of your interview recordings, transcripts, notes, and quiz results (&quot;User Content&quot;). By uploading User Content, you grant us a worldwide, royalty-free license to store, process, and display your content solely for the purpose of providing the Platform services to you. We may use anonymized User Content to improve our AI models.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">4. Payment & Billing</h2>
              <div className="bg-red-50 border border-red-200 rounded-xl p-5 mb-4">
                <p className="text-red-800"><strong>REFUND POLICY:</strong> Pro and Premium subscriptions come with a 30-day money-back guarantee. After 30 days, payments are non-refundable. If you cancel mid-cycle, you retain access until the end of your billing period. Prorated refunds are not provided after the initial 30-day period except where required by law.</p>
              </div>
              <p>All payments are processed through Paddle, our authorized payment processor. Paddle handles VAT calculation and remittance in 170+ countries. You agree to provide accurate billing information and authorize us to charge your payment method for the selected plan.</p>
              <p className="mt-2">Prices are subject to change with 30 days notice. Price changes will not affect your current billing cycle.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">5. Free Plan & Advertising</h2>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 mb-4">
                <p className="text-amber-900"><strong>FREE PLAN USERS:</strong> The Free plan is supported by advertising. You will see non-intrusive advertisements while using the Platform on the Free plan. We use anonymized data (practice topics, difficulty level) to serve relevant ads. Personal information is never shared with advertisers. You can remove all advertisements by upgrading to a paid plan (Pro or Premium) at any time.</p>
              </div>
              <p>The Free plan includes: 5 interviews per month, 50+ practice quizzes, 10 interview notes, basic analytics, and community support. Features and limits are subject to change. We reserve the right to modify Free plan features or introduce new limitations with reasonable notice.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">6. Account Deletion & Data Retention</h2>
              <div className="bg-red-50 border border-red-200 rounded-xl p-5 mb-4">
                <p className="text-red-800"><strong>DATA RETENTION:</strong> Upon account deletion, your interview recordings, practice data, and notes are removed from active view. However, certain data (transaction records, invoices, legal correspondence) is retained for 5 years to comply with tax, accounting, and legal obligations. This retention period is mandatory and non-negotiable.</p>
              </div>
              <p>You may request a copy of your stored data at any time by emailing <a href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "interviewbanker@gmail.com"}`} className="text-primary hover:underline">{process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "interviewbanker@gmail.com"}</a>. See our Privacy Policy for full details on your data rights.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">7. User Responsibilities</h2>
              <p>You are responsible for:</p>
              <ul className="list-disc pl-5 space-y-1 mt-1">
                <li>Maintaining the confidentiality of your account credentials</li>
                <li>All activities that occur under your account</li>
                <li>Ensuring your use complies with all applicable laws</li>
                <li>Obtaining consent before recording any third party</li>
                <li>Using the Platform ethically and not for cheating on live interviews or exams</li>
                <li>Providing accurate and up-to-date account information</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">8. Limitation of Liability</h2>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 mb-4">
                <p className="text-amber-900"><strong>THE PLATFORM IS PROVIDED &quot;AS IS&quot; WITHOUT WARRANTIES OF ANY KIND.</strong> We do not guarantee that the Platform will be uninterrupted, error-free, or that AI feedback will be 100% accurate. Interview preparation results may vary. We are not responsible for interview outcomes, hiring decisions, or career results.</p>
              </div>
              <p>To the maximum extent permitted by law, InterviewBanker shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the Platform. Our total liability in any matter shall not exceed the amount you paid us in the 12 months preceding the claim.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">9. Indemnification</h2>
              <p>You agree to defend, indemnify, and hold harmless InterviewBanker and its officers, directors, employees, and agents from any claims, damages, losses, or expenses arising from: your use of the Platform, your violation of these Terms, your violation of third-party rights, or your User Content.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">10. Suspension & Termination</h2>
              <p>We reserve the right to suspend or terminate your account at any time for: violation of these Terms, illegal activity, abusive behavior, non-payment, or extended inactivity (12+ months on free plan). Upon termination, your right to access the Platform ceases immediately. You may request a data export before account closure.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">11. Governing Law</h2>
              <p>These Terms shall be governed by and construed in accordance with the laws of Ireland (EU). Any disputes arising from these Terms shall be subject to the exclusive jurisdiction of the courts of Ireland. For users in the EU, you may also have rights under your local consumer protection laws.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">12. Dispute Resolution</h2>
              <p>Before filing a formal legal claim, you agree to contact us at <a href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "interviewbanker@gmail.com"}`} className="text-primary hover:underline">{process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "interviewbanker@gmail.com"}</a> to attempt to resolve the dispute informally. We will work in good faith to resolve any issues within 60 days. If informal resolution fails, disputes will be resolved through binding arbitration in Dublin, Ireland, unless prohibited by local law.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">13. Severability</h2>
              <p>If any provision of these Terms is found to be unenforceable or invalid, that provision will be limited or eliminated to the minimum extent necessary, and the remaining provisions will remain in full force and effect.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">14. Entire Agreement</h2>
              <p>These Terms, together with our Privacy Policy, constitute the entire agreement between you and InterviewBanker regarding your use of the Platform and supersede all prior agreements and understandings.</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">15. Contact Us</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li>Legal inquiries: <a href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "interviewbanker@gmail.com"}`} className="text-primary hover:underline">{process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "interviewbanker@gmail.com"}</a></li>
                <li>All inquiries: <a href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "interviewbanker@gmail.com"}`} className="text-primary hover:underline">{process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "interviewbanker@gmail.com"}</a></li>
              </ul>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
