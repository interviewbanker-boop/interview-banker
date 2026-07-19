"use client";

// ── Audio Level Meter (VU Meter) ────────────────────────────
// Reads RMS level from an AnalyserNode and renders a live
// visual indicator. Independent of Deepgram — pure client-side
// audio signal diagnostic. Stays in production as a standing
// diagnostic tool per the mic-reliability spec.

import { useEffect, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";

// ── Types ────────────────────────────────────────────────

export interface AudioLevelMeterProps {
  /** An AnalyserNode connected to the mic source. */
  analyserNode: AnalyserNode | null;
  /** Whether the session is actively recording. */
  active: boolean;
  /** Compact mode (for inline display in status bars). */
  compact?: boolean;
  /** Optional label. */
  label?: string;
  /** Additional CSS class. */
  className?: string;
}

// ── Constants ────────────────────────────────────────────

const FFT_SIZE = 256;
const SMOOTHING = 0.8;
const METER_FPS = 30;

// ── Component ────────────────────────────────────────────

export default function AudioLevelMeter({
  analyserNode,
  active,
  compact = false,
  label,
  className,
}: AudioLevelMeterProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number>(0);
  const levelRef = useRef(0); // smoothed RMS 0-1

  // Configure analyser when it changes
  useEffect(() => {
    if (analyserNode) {
      analyserNode.fftSize = FFT_SIZE;
      analyserNode.smoothingTimeConstant = SMOOTHING;
    }
  }, [analyserNode]);

  const draw = useCallback(() => {
    if (!analyserNode || !active) {
      levelRef.current = 0;
    } else {
      const data = new Float32Array(analyserNode.frequencyBinCount);
      analyserNode.getFloatTimeDomainData(data);

      // Compute RMS
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        sum += data[i] * data[i];
      }
      const rms = Math.sqrt(sum / data.length);
      // Map to 0-1 with some amplification for visual clarity
      // Typical mic RMS is 0.01-0.3, so we scale up
      const rawLevel = Math.min(1, rms * 5);

      // Smooth
      levelRef.current = levelRef.current * 0.7 + rawLevel * 0.3;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const level = levelRef.current;

    // Clear
    ctx.clearRect(0, 0, w, h);

    if (compact) {
      // Compact: simple bar
      const barWidth = Math.round(level * w);
      const color =
        level > 0.6 ? "#22c55e" : // green
        level > 0.15 ? "#eab308" : // yellow
        level > 0.02 ? "#f97316" : // orange — very quiet
        "#ef4444"; // red — essentially silent

      ctx.fillStyle = "#e5e7eb"; // track background
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, barWidth, h);
    } else {
      // Full: segmented VU meter
      const segmentCount = 20;
      const gap = 2;
      const segW = (w - gap * (segmentCount - 1)) / segmentCount;
      const segH = h;
      const filled = Math.round(level * segmentCount);

      for (let i = 0; i < segmentCount; i++) {
        const x = i * (segW + gap);
        const isFilled = i < filled;

        let color: string;
        if (i >= segmentCount * 0.85) color = "#ef4444"; // red — clipping
        else if (i >= segmentCount * 0.65) color = "#eab308"; // yellow — loud
        else color = "#22c55e"; // green — good

        ctx.fillStyle = isFilled ? color : "#e5e7eb";
        ctx.fillRect(x, 0, segW, segH);
      }
    }

    rafRef.current = requestAnimationFrame(draw);
  }, [analyserNode, active, compact]);

  // Start/stop animation loop
  useEffect(() => {
    if (active && analyserNode) {
      rafRef.current = requestAnimationFrame(draw);
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [active, analyserNode, draw]);

  if (!active && !compact) {
    return (
      <div className={cn("flex items-center gap-2 text-xs text-muted-foreground", className)}>
        {label && <span className="font-medium">{label}</span>}
        <span>🎤 Inactive</span>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-2", compact ? "" : "flex-col", className)}>
      {label && (
        <span className={cn("font-medium", compact ? "text-[10px]" : "text-[10px] uppercase tracking-wide text-muted-foreground")}>
          {label}
        </span>
      )}
      <canvas
        ref={canvasRef}
        width={compact ? 60 : 160}
        height={compact ? 6 : 12}
        className={cn(
          "rounded",
          compact ? "w-[60px] h-1.5" : "w-40 h-3"
        )}
      />
      {/* Signal status indicator */}
      {active && !compact && (
        <span className={cn(
          "text-[9px] font-medium",
          levelRef.current > 0.15 ? "text-green-600" :
          levelRef.current > 0.02 ? "text-amber-600" :
          "text-red-500"
        )}>
          {levelRef.current > 0.15 ? "● Signal OK" :
           levelRef.current > 0.02 ? "● Weak signal" :
           "● No signal"}
        </span>
      )}
    </div>
  );
}

// ── Helper: Create an AnalyserNode for a MediaStream ────

/**
 * Create an AnalyserNode attached to the given MediaStream.
 * Returns null if AudioContext is unavailable or stream has no tracks.
 * The caller owns the AudioContext lifetime.
 */
export function createStreamAnalyser(
  audioContext: AudioContext,
  stream: MediaStream,
): AnalyserNode | null {
  try {
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = FFT_SIZE;
    analyser.smoothingTimeConstant = SMOOTHING;
    source.connect(analyser);
    // Do NOT connect to destination — we only read, not play
    return analyser;
  } catch (e) {
    console.warn("[AudioLevelMeter] Failed to create analyser:", e instanceof Error ? e.message : String(e));
    return null;
  }
}
