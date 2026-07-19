import Image from "next/image";

const platforms = [
  { name: "Zoom", logo: "/platforms/Zoom-Logo.png" },
  { name: "Microsoft Teams", logo: "/platforms/microsoft_teams_logo.png" },
  { name: "Google Meet", logo: "/platforms/google-meet.png" },
  { name: "Webex", logo: "/platforms/Cisco_Webex_logo.webp" },
  { name: "Chrome", logo: "/platforms/Google_Chrome.webp" },
  { name: "Edge", logo: "/platforms/edge browser.png" },
  { name: "HackerRank", logo: "/platforms/hacker rank logo.png" },
];

export default function InterviewPlatforms() {
  return (
    <section className="py-20 bg-white">
      <div className="container-page">
        <div className="text-center mb-12">
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">Compatibility</p>
          <h2 className="text-3xl font-bold text-foreground">Supports All Major Interview Platforms</h2>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto text-sm">
            InterviewBanker works seamlessly with every platform you&apos;ll encounter — from video calls to coding assessments
          </p>
        </div>

        <div className="max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-4">
          {platforms.map((p) => (
            <div
              key={p.name}
              className="group flex flex-col items-center gap-3 bg-white rounded-xl p-5 border border-border hover:border-primary/20 hover:shadow-md hover:-translate-y-0.5 transition-[box-shadow,transform,border-color] duration-200 ease-out"
            >
              <div className="h-12 flex items-center justify-center">
                <Image
                  src={p.logo}
                  alt={p.name}
                  width={80}
                  height={36}
                  className="max-h-10 w-auto object-contain transition-opacity duration-200"
                  unoptimized
                />
              </div>
              <span className="text-[11px] text-muted-foreground text-center font-medium">{p.name}</span>
            </div>
          ))}
        </div>

        <p className="text-center text-[10px] text-muted-foreground mt-8">
          Our browser extension works on Chrome and Edge. Native app support for other platforms.
        </p>
      </div>
    </section>
  );
}
