#!/bin/bash
# Stream 5 seconds of mic audio through relay and check if Deepgram transcribes
cd "C:\Users\dpy88\Documents\my-clone"

# Capture microphone → PCM → pipe to test node script
ffmpeg -f dshow -i audio="Conjunto de microfones (Tecnologia Intel® Smart Sound para microfones digitais)" -t 5 -f s16le -acodec pcm_s16le -ar 16000 -ac 1 - 2>/dev/null | node --input-type=module -e '
import WebSocket from "ws";
const ws = new WebSocket("ws://localhost:3001");
let chunks = 0;
let output = "";
ws.on("open", () => {
  ws.send(JSON.stringify({type:"start",language:"en",sampleRate:16000}));
  process.stdin.on("data", (chunk) => { ws.send(chunk); chunks++; });
  process.stdin.on("end", () => { setTimeout(() => ws.send(JSON.stringify({type:"stop"})), 1000); });
});
ws.on("message", (d) => {
  const m = JSON.parse(d.toString());
  if (m.type === "transcript" && m.text) output += m.text + "\n";
});
ws.on("close", () => { console.log(output || "NO TRANSCRIPT"); process.exit(0); });
setTimeout(() => process.exit(1), 15000);
' 2>&1
