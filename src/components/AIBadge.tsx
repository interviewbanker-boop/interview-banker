import { SparklesIcon } from "@/components/icons";

export default function AIBadge() {
  return (
    <div className="inline-flex items-center gap-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white rounded-2xl px-6 py-4 shadow-xl shadow-blue-500/25 hover:shadow-2xl hover:shadow-blue-500/40 transition-all duration-300 hover:scale-[1.02]">
      <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center shrink-0">
        <span className="text-2xl">⭐</span>
      </div>
      <div className="text-left">
        <div className="text-base font-bold tracking-tight">Top AI Interview Assistant Certification</div>
        <div className="text-sm text-blue-100 flex items-center gap-1.5 mt-0.5">
          Powered by Claude AI
          <SparklesIcon size={12} className="text-amber-300" />
          <span className="text-blue-200 font-medium">· Advanced Feedback Engine</span>
        </div>
      </div>
    </div>
  );
}
