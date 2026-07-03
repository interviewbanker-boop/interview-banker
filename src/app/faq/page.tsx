import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ComprehensiveFAQ from "@/components/ComprehensiveFAQ";
import { navItems } from "@/lib/mockData";

export default function FAQPage() {
  return (
    <>
      <Header navItems={navItems} />
      <main className="pt-20">
        <ComprehensiveFAQ />
      </main>
      <Footer />
    </>
  );
}
