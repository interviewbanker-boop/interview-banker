import Header from "@/components/Header";
import PricingSection from "@/components/PricingSection";
import Footer from "@/components/Footer";
import { navItems, pricingTiers, pricingFeatures } from "@/lib/mockData";

export default function PricingPage() {
  return (
    <>
      <Header navItems={navItems} />
      <main className="pt-16">
        <PricingSection tiers={pricingTiers} features={pricingFeatures} />
      </main>
      <Footer />
    </>
  );
}
