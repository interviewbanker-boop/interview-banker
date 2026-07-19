import Link from "next/link";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import CompanyLogosCarousel from "@/components/CompanyLogosCarousel";
import LiveCoachPreview from "@/components/LiveCoachPreview";
import VoiceFeatures from "@/components/VoiceFeatures";
import SuccessStories from "@/components/SuccessStories";
import InterviewPlatforms from "@/components/InterviewPlatforms";
import Footer from "@/components/Footer";
import { navItems, heroContent, voiceFeatures } from "@/lib/mockData";

const resources = [
  { value: "1,000+", label: "Interview Questions", sub: "Technical, behavioral, case & brainteasers" },
  { value: "127", label: "Downloadable Files", sub: "Excel models, Word decks & PDF guides" },
  { value: "83", label: "CV Templates", sub: "Professional designs, every career stage" },
  { value: "94", label: "Research Tools", sub: "Curated links — Bloomberg to SEC EDGAR" },
  { value: "7", label: "Course Modules", sub: "35 in-depth slide-by-side lessons + quizzes" },
  { value: "24/7", label: "AI Practice", sub: "Live AI voice coaching with real-time hints & answers" },
];

export default function Home() {
  return (
    <>
      <Header navItems={navItems} />
      <main>
        <Hero tagline={heroContent.tagline} subtitle={heroContent.subtitle} primaryCta={heroContent.primaryCta} secondaryCta="View Pricing" />

        <CompanyLogosCarousel />

        <LiveCoachPreview />

        <VoiceFeatures features={voiceFeatures} />

        <InterviewPlatforms />

        <SuccessStories />

        {/* Resources overview — big numbers */}
        <section className="py-16 bg-white">
          <div className="max-w-5xl mx-auto px-6 text-center">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Everything you need</p>
            <h2 className="text-2xl font-bold text-foreground mb-2">Your Complete Interview Toolkit</h2>
            <p className="text-sm text-muted-foreground mb-10 max-w-xl mx-auto">
              Every resource a finance candidate needs — from day-one prep to final-round mastery
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {resources.map((r) => (
                <div key={r.label} className="bg-muted/30 rounded-2xl p-5 hover:bg-muted/50 transition-colors">
                  <div className="text-2xl font-bold text-primary mb-1">{r.value}</div>
                  <div className="text-sm font-semibold text-foreground">{r.label}</div>
                  <div className="text-[10px] text-muted-foreground mt-1">{r.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="py-16 bg-white text-center">
          <Link href="/app" className="inline-flex items-center gap-2 bg-primary text-white px-8 py-4 rounded-xl text-base font-semibold hover:opacity-90 transition-opacity shadow-lg shadow-primary/25">
            Get Started — Ace Your Next Interview →
          </Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
