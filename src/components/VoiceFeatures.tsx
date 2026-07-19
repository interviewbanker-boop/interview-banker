import { MicIcon, BrainIcon, EyeOffIcon, RefreshIcon } from "@/components/icons";
import type { FeatureCard } from "@/types";

const iconMap: Record<string, React.ComponentType<{ size?: number }>> = {
  Mic: MicIcon,
  Brain: BrainIcon,
  EyeOff: EyeOffIcon,
  Refresh: RefreshIcon,
};

interface VoiceFeaturesProps {
  features: FeatureCard[];
}

export default function VoiceFeatures({ features }: VoiceFeaturesProps) {
  return (
    <section className="py-20 bg-white">
      <div className="container-page">
        {/* Section header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground">
            Real-Time Audio Capture & AI Analysis
          </h2>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
            Real-time speech recognition, knowledge-based personalized answers, compatible with all video conferencing platforms — zero configuration, works out of the box
          </p>
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature) => {
            const Icon = iconMap[feature.icon];
            return (
              <div
                key={feature.title}
                className="bg-white rounded-2xl p-6 border border-border hover:border-primary/30 hover:shadow-lg transition-[box-shadow,border-color] duration-200 group"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/15 transition-colors">
                  {Icon && (
                    <Icon size={24} />
                  )}
                </div>
                <h3 className="font-semibold text-lg text-foreground mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
