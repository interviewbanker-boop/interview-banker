"use client";

import Image from "next/image";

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
];

export default function CompanyLogosCarousel() {
  const doubled = [...companies, ...companies];

  return (
    <div className="max-w-6xl mx-auto">
      <p className="text-center text-xs text-muted-foreground mb-5">
        Trusted by candidates interviewing at 30+ leading firms
      </p>
      <div
        className="relative overflow-hidden group"
        style={{ maskImage: "linear-gradient(to right, transparent, black 8%, black 92%, transparent)" }}
      >
        <div className="flex animate-marquee-fast group-hover:[animation-play-state:paused]">
          {doubled.map((c, i) => (
            <div
              key={`${c.name}-${i}`}
              className="flex-shrink-0 w-[180px] flex flex-col items-center gap-2 mx-4 group/logo cursor-default"
            >
              <div className="h-14 flex items-center justify-center transition-all duration-300">
                <Image
                  src={c.logo}
                  alt={c.name}
                  width={150}
                  height={48}
                  className="max-w-full max-h-full object-contain grayscale opacity-40 group-hover/logo:grayscale-0 group-hover/logo:opacity-100 transition-all duration-300 scale-95 group-hover/logo:scale-105"
                  unoptimized
                />
              </div>
              <span className="text-[10px] text-muted-foreground font-medium whitespace-nowrap opacity-0 group-hover/logo:opacity-100 transition-opacity duration-200">
                {c.name}
              </span>
            </div>
          ))}
        </div>
      </div>
      <style jsx>{`
        @keyframes marquee-fast {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee-fast {
          animation: marquee-fast 30s linear infinite;
        }
      `}</style>
    </div>
  );
}
