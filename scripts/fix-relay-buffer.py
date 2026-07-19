"""Add audio buffering + browser-side wait-for-listening to the relay."""
with open("ws-relay-server.mjs", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add audio buffer vars
old1 = "  let lastFinalText = \"\";\n"
new1 = "  let lastFinalText = \"\";\n  // Buffer audio until Deepgram is ready\n  const audioBuffer = [];\n  let audioBufferFlushed = false;\n"
content = content.replace(old1, new1)

# 2. In the binary audio handler, buffer if not ready
old2 = """    if (!msg) {
      // Binary audio frame → forward to Deepgram
      if (deepgramWs && deepgramWs.readyState === 1 && isActive) {
        try { deepgramWs.send(data); } catch {}
      }
      return;
    }"""
new2 = """    if (!msg) {
      // Binary audio frame → forward to Deepgram, buffer if not ready yet
      if (deepgramWs && deepgramWs.readyState === 1 && isActive) {
        try { deepgramWs.send(data); } catch {}
      } else if (!audioBufferFlushed) {
        // Deepgram not ready yet — buffer until connected
        audioBuffer.push(data);
        if (audioBuffer.length <= 3) console.log(`[client] Buffering audio (${audioBuffer.length} chunks, waiting for Deepgram)...`);
      }
      return;
    }"""
content = content.replace(old2, new2)

# 3. Flush buffer when Deepgram connects (in the deepgramWs.onopen handler)
old3 = "        console.log(\"[deepgram] Connected\");\n        isActive = true;\n        send({ type: \"status\", state: \"listening\" });"
new3 = "        console.log(\"[deepgram] Connected\");\n        isActive = true;\n        // Flush buffered audio\n        if (audioBuffer.length > 0) {\n          console.log(`[deepgram] Flushing ${audioBuffer.length} buffered audio chunks`);\n          for (const chunk of audioBuffer) {\n            try { deepgramWs.send(chunk); } catch {}\n          }\n          audioBuffer.length = 0;\n        }\n        audioBufferFlushed = true;\n        send({ type: \"status\", state: \"listening\" });"
content = content.replace(old3, new3)

# 4. Clear buffer on stop/disconnect
old4 = "    console.log(`[client] Stop (${utteranceCount} utterances)`);\n        await disconnectDeepgram();"
new4 = "    console.log(`[client] Stop (${utteranceCount} utterances)`);\n        audioBuffer.length = 0;\n        audioBufferFlushed = false;\n        await disconnectDeepgram();"
content = content.replace(old4, new4)

# 5. Reset buffer on disconnect
old5 = "  clientWs.on(\"close\", () => {\n    console.log(`[client] Disconnected (${wss.clients.size - 1} remaining)`);\n    disconnectDeepgram();\n  });"
new5 = "  clientWs.on(\"close\", () => {\n    audioBuffer.length = 0;\n    audioBufferFlushed = false;\n    console.log(`[client] Disconnected (${wss.clients.size - 1} remaining)`);\n    disconnectDeepgram();\n  });"
content = content.replace(old5, new5)

with open("ws-relay-server.mjs", "w", encoding="utf-8") as f:
    f.write(content)
print("All relay fixes applied")
