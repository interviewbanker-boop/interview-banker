import Header from "@/components/Header";
import Hero from "@/components/Hero";
import CompanyLogosCarousel from "@/components/CompanyLogosCarousel";
import VoiceFeatures from "@/components/VoiceFeatures";
import InterviewPlatforms from "@/components/InterviewPlatforms";
import SuccessStories from "@/components/SuccessStories";
import ComprehensiveFAQ from "@/components/ComprehensiveFAQ";
import MockInterviewDemo from "@/components/MockInterviewDemo";
import Footer from "@/components/Footer";
import { navItems, heroContent, voiceFeatures } from "@/lib/mockData";

export default function Home() {
  return (
    <>
      <Header navItems={navItems} />
      <main>
        {/* Hero — tagline, CTAs, badge, counter */}
        <Hero tagline={heroContent.tagline} subtitle={heroContent.subtitle} primaryCta={heroContent.primaryCta} secondaryCta="View Pricing" />

        {/* Company Logos Carousel — 30+ logos, seamless marquee */}
        <section className="py-12 bg-white">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-foreground">Trusted by Candidates Interviewing At</h2>
          </div>
          <CompanyLogosCarousel />
        </section>

        {/* Interactive Demo — Candidate vs Interviewer dual perspective */}
        <MockInterviewDemo />

        {/* Interview Platforms — Zoom, Teams, Meet, Webex, etc. */}
        <InterviewPlatforms />

        {/* Success Stories — 8 case study carousel */}
        <SuccessStories />

        {/* Features — Voice AI */}
        <VoiceFeatures features={voiceFeatures} />

        {/* Comprehensive FAQ — 35+ questions accordion */}
        <ComprehensiveFAQ />
      </main>
      <Footer />
    </>
  );
}
