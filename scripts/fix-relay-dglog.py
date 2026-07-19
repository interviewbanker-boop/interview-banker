"""Add logging of ALL Deepgram messages to diagnose transcript issue."""
with open("ws-relay-server.mjs", "r", encoding="utf-8") as f:
    content = f.read()

# Log every Deepgram message
old = "      deepgramWs.on(\"message\", (data) => {\n        try {\n          const msg = JSON.parse(data.toString());\n          handleDeepgramMessage(msg);\n        } catch {}\n      });"
new = "      deepgramWs.on(\"message\", (data) => {\n        try {\n          const msg = JSON.parse(data.toString());\n          const dgType = msg.type || \"unknown\";\n          if (dgType !== \"Results\" || (msg.is_final && msg.channel?.alternatives?.[0]?.transcript)) {\n            console.log(`[deepgram] << ${dgType}${msg.is_final ? \" final\" : \"\"}${msg.channel?.alternatives?.[0]?.transcript ? \": \" + JSON.stringify(msg.channel.alternatives[0].transcript) : \"\"}`);\n          }\n          handleDeepgramMessage(msg);\n        } catch {}\n      });"
content = content.replace(old, new)

# Also log the raw message handler to confirm audio IS arriving
# Add audio frame counter and periodic logging
old2 = "    if (!msg) {\n      // Binary audio frame → forward to Deepgram, buffer if not ready yet"
new2 = """    if (!msg) {
      // Binary audio frame → forward to Deepgram, buffer if not ready yet
      if (!clientWs._audioCount) clientWs._audioCount = 0;
      clientWs._audioCount++;
      if (clientWs._audioCount <= 2 || clientWs._audioCount % 500 === 0) {
        console.log(`[client] Audio frame #${clientWs._audioCount} (${data.length || data.byteLength} bytes)${!isActive ? \" [buffering]\" : \"\"}`);
      }"""
content = content.replace(old2, new2)

with open("ws-relay-server.mjs", "w", encoding="utf-8") as f:
    f.write(content)
print("Deepgram logging added")
