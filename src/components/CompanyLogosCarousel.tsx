"use client";

const companies = [
  { name: "Goldman Sachs", logo: "/companies/Goldman-Sachs-Logo.jpg" },
  { name: "JPMorgan Chase", logo: "/companies/jp morgan chase.png" },
  { name: "Morgan Stanley", logo: "/companies/morgan stanley.png" },
  { name: "Bank of America", logo: "/companies/bank of america.png" },
  { name: "Citi", logo: "/companies/CITI.png" },
  { name: "Barclays", logo: "/companies/Barclays-Logo.jpg" },
  { name: "UBS", logo: "/companies/UBS-Logo.wine.png" },
  { name: "Deutsche Bank", logo: "/companies/deutsche bank.png" },
  { name: "HSBC", logo: "/companies/HSBC-Logo.png" },
  { name: "Blackstone", logo: "/companies/Blackstone-logo.png" },
  { name: "KKR", logo: "/companies/KKR.png" },
  { name: "Lazard", logo: "/companies/lazard logo png.jpg" },
  { name: "Santander", logo: "/companies/santander CIB.png" },
  { name: "Nomura", logo: "/companies/Nomura-Logo.jpg" },
  { name: "Allianz", logo: "/companies/Allianz.png" },
  { name: "RBC", logo: "/companies/Royal-Bank-of-Canada-Logo.png" },
  { name: "Societe Generale", logo: "/companies/Societe-Generale-Logo.jpg" },
  { name: "Temasek", logo: "/companies/temasek.png" },
  { name: "BBVA", logo: "/companies/BBVA-Logo.png" },
  { name: "Big 4", logo: "/companies/big 4.png" },
  { name: "BlackRock", logo: "/companies/blackrock-logo.png" },
  { name: "CACIB", logo: "/companies/CACIB.png" },
  { name: "CITIC", logo: "/companies/CITIC china logo.jpg" },
  { name: "Greenhill", logo: "/companies/grenhill.jpg" },
  { name: "Houlihan Lokey", logo: "/companies/houlihan lokey logo.png" },
  { name: "Natixis", logo: "/companies/natixis.png" },
  { name: "Permira", logo: "/companies/Permira_Logo_Main.png" },
  { name: "Perella Weinberg", logo: "/companies/PWP_logo.png" },
  { name: "Rabobank", logo: "/companies/rabobank.jpg" },
  { name: "Rothschild & Co", logo: "/companies/rothschild-co-logo-png.png" },
  { name: "Tata Capital", logo: "/companies/tata_capital_logo.webp" },
];

// Render 4 copies to guarantee the viewport is always filled + seamless wrap
const track = [...companies, ...companies, ...companies, ...companies];

export default function CompanyLogosCarousel() {
  return (
    <section className="py-14 bg-white overflow-hidden">
      <div className="max-w-full mx-auto px-2">
        <div className="text-center mb-8">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-[0.15em]">AI-powered prep for candidates interviewing at</p>
        </div>

        <div className="relative marquee-container">
          <div className="marquee-track group">
            {track.map((c, i) => (
              <div
                key={`${c.name}-${i}`}
                className="flex-shrink-0 w-[140px] flex items-center justify-center mx-1.5 group/logo cursor-default"
              >
                <div className="h-20 flex items-center justify-center">
                  <img
                    src={c.logo}
                    alt={c.name}
                    className="max-w-full max-h-full h-16 object-contain grayscale opacity-50 group-hover/logo:grayscale-0 group-hover/logo:opacity-100 transition-[opacity,filter] duration-200 group-hover/logo:scale-[1.03]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      <style jsx>{`
        .marquee-container {
          overflow: hidden;
          mask-image: linear-gradient(to right, transparent, black 3%, black 97%, transparent);
          -webkit-mask-image: linear-gradient(to right, transparent, black 3%, black 97%, transparent);
        }
        .marquee-track {
          display: flex;
          width: max-content;
          animation: marquee 24s linear infinite;
        }
        .marquee-track:hover {
          animation-play-state: paused;
        }
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </section>
  );
}
