// ── Shared AudioWorklet Module ────────────────────────────────
// Extracted from dual-stream-audio.ts as the single PCM encoding
// pipeline for AssistantLiveCoach's audio capture.
//
// Converts Float32 audio samples to Int16 PCM and transfers the
// buffer to the main thread via postMessage. Runs on a separate
// real-time thread (AudioWorklet), avoiding the main-thread
// blocking issues of the deprecated ScriptProcessorNode.

// ── Worklet Processor Code (string blob) ──────────────────────

export const WORKLET_CODE = `
class AudioProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const i = inputs[0];
    if (i && i[0] && i[0].length) {
      const f = i[0];
      const o = new Int16Array(f.length);
      for (let j = 0; j < f.length; j++) {
        const s = Math.max(-1, Math.min(1, f[j]));
        o[j] = s < 0 ? s * 0x8000 : s * 0x7FFF;
      }
      this.port.postMessage(o.buffer, [o.buffer]);
    }
    return true;
  }
}
registerProcessor('ap', AudioProcessor);
`;

// ── Worklet Factory ───────────────────────────────────────────
// Tries AudioWorkletNode first, falls back to ScriptProcessorNode
// for older browsers. Returns the node (caller must store in a ref
// to prevent GC — do NOT let this become a local variable in a
// useCallback/async function).

export type OnPcmDataCallback = (data: ArrayBuffer) => void;

export async function createAudioWorklet(
  ctx: AudioContext,
  source: MediaStreamAudioSourceNode,
  onData: OnPcmDataCallback,
): Promise<AudioWorkletNode | ScriptProcessorNode> {
  try {
    const blob = new Blob([WORKLET_CODE], {
      type: "application/javascript",
    });
    const url = URL.createObjectURL(blob);
    await ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);

    const node = new AudioWorkletNode(ctx, "ap");
    node.port.onmessage = (e: MessageEvent) => {
      onData(e.data as ArrayBuffer);
    };
    source.connect(node);

    // CRITICAL: AudioWorkletNode MUST have its output connected to the
    // audio graph destination. Without this, Chrome (and other browsers)
    // may never call process(), so no PCM data flows. We connect through
    // a silent GainNode to prevent audible feedback.
    const silentGain = ctx.createGain();
    silentGain.gain.value = 0;
    node.connect(silentGain);
    silentGain.connect(ctx.destination);

    console.log("[shared-audio-worklet] AudioWorkletNode created and connected to silent output");
    return node;
  } catch (err) {
    console.warn("[shared-audio-worklet] AudioWorkletNode failed, falling back to ScriptProcessorNode:", err instanceof Error ? err.message : String(err));
    // Fallback to ScriptProcessorNode for older browsers
    const processor = ctx.createScriptProcessor(2048, 1, 1);
    processor.onaudioprocess = (ev: AudioProcessingEvent) => {
      const f = ev.inputBuffer.getChannelData(0);
      const o = new Int16Array(f.length);
      for (let i = 0; i < f.length; i++) {
        const s = Math.max(-1, Math.min(1, f[i]));
        o[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
      }
      onData(o.buffer.slice(0));
    };
    source.connect(processor);
    processor.connect(ctx.destination);
    return processor;
  }
}
