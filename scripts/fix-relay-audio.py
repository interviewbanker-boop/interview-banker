"""Fix relay message handler: try JSON first, binary fallback."""
with open("ws-relay-server.mjs", "r", encoding="utf-8") as f:
    content = f.read()

old = """  clientWs.on("message", async (data) => {
    // Binary = audio frame → forward to Deepgram
    const isText = typeof data === "string" ||
      (Buffer.isBuffer(data) && data.length > 0 && data[0] === 0x7B); // 0x7B = "{"

    if (!isText) {
      if (deepgramWs && deepgramWs.readyState === 1 && isActive) {
        try { deepgramWs.send(data); } catch {}
      }
      return;
    }

    // Text = JSON command
    try {
      console.log(`[client] Raw(${typeof data}):`, String(data).slice(0,150)); const msg = JSON.parse(typeof data === "string" ? data : data.toString());"""

new = """  clientWs.on("message", async (data) => {
    // Try JSON first — text commands are JSON. If parse fails, treat as binary audio.
    const raw = typeof data === "string" ? data : data.toString("utf-8");
    let msg = null;
    try { msg = JSON.parse(raw); } catch { /* not JSON → binary audio */ }

    if (!msg) {
      // Binary audio frame → forward to Deepgram
      if (deepgramWs && deepgramWs.readyState === 1 && isActive) {
        try { deepgramWs.send(data); } catch {}
      }
      return;
    }

    // Text = JSON command
    try {
      if (msg.type !== "start") console.log(`[client] Msg: ${msg.type || "?"}`);"""

if old in content:
    content = content.replace(old, new)
    print("FIXED")
else:
    print("NOT FOUND")
    for i, line in enumerate(content.split("\n")):
        if "isText" in line or "data[0] === 0x7B" in line:
            print(f"  L{i+1}: {line.strip()[:100]}")

with open("ws-relay-server.mjs", "w", encoding="utf-8") as f:
    f.write(content)
