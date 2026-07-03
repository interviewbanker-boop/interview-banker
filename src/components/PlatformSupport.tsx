import React from "react";
import Image from "next/image";
import type { Platform } from "@/types";

interface PlatformSupportProps {
  platforms: Platform[];
}

export default function PlatformSupport({ platforms }: PlatformSupportProps) {
  return (
    <section className="py-20 bg-muted/50">
      <div className="container-page">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground">
            Supports All Major Interview Platforms
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            No matter which platform your interview is on, InterviewBanker works seamlessly
          </p>
        </div>

        {/* Platform logo grid */}
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-4 max-w-4xl mx-auto">
          {platforms.map((platform) => (
            <div
              key={platform.name}
              className="flex flex-col items-center gap-2 bg-white rounded-xl p-4 border border-border hover:border-primary/30 hover:shadow-md transition-all group"
            >
              <div className="w-12 h-12 flex items-center justify-center">
                <Image
                  src={platform.src}
                  alt={platform.alt}
                  width={48}
                  height={48}
                  className="max-w-full max-h-full object-contain group-hover:scale-110 transition-transform"
                />
              </div>
              <span className="text-xs text-muted-foreground text-center font-medium">
                {platform.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
