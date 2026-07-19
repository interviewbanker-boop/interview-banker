"""Add diagnostic logging to LiveCoach.tsx audio pipeline."""
import re

with open("src/components/LiveCoach.tsx", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Fix empty-state message
content = content.replace(
    "Listening… speak to see the transcript.",
    "Listening… transcript will appear as audio is detected."
)
print("1. Empty-state message: fixed")

# 2. Add audio chunk counter + logging to sendAudio
old = "  const sendAudio = useCallback((data: ArrayBuffer) => {\n    if (wsRef.current?.readyState === WebSocket.OPEN && isRecordingRef.current) wsRef.current.send(data);\n  }, []);"
new = """  const audioChunkCount = useRef(0);
  const sendAudio = useCallback((data: ArrayBuffer) => {
    if (wsRef.current?.readyState === WebSocket.OPEN && isRecordingRef.current) {
      wsRef.current.send(data);
      audioChunkCount.current++;
      if (audioChunkCount.current <= 5 || audioChunkCount.current % 200 === 0) {
        console.log("[live-coach] Audio chunk #" + audioChunkCount.current + " sent (" + data.byteLength + " bytes)");
      }
    }
  }, []);"""
if old in content:
    content = content.replace(old, new)
    print("2. sendAudio logging: OK")
else:
    print("2. sendAudio: NOT FOUND")

# 3. Add tab audio track logging
old3 = "      ds.getVideoTracks().forEach(t => t.stop());\n      const audioTracks = ds.getAudioTracks();\n      if (audioTracks.length > 0) {\n        streams.push(new MediaStream(audioTracks));\n        sourceLabel = \"tab\";\n      }"
new3 = "      ds.getVideoTracks().forEach(t => t.stop());\n      const audioTracks = ds.getAudioTracks();\n      console.log(\"[live-coach] Tab audio tracks: \" + audioTracks.length, audioTracks.map(function(t){return {label:t.label,muted:t.muted,readyState:t.readyState};}));\n      if (audioTracks.length > 0) {\n        streams.push(new MediaStream(audioTracks));\n        sourceLabel = \"tab\";\n      } else {\n        console.warn(\"[live-coach] Tab shared but NO audio track - check 'Share tab audio' checkbox\");\n      }"
if old3 in content:
    content = content.replace(old3, new3)
    print("3. Tab audio logging: OK")
else:
    print("3. Tab audio: NOT FOUND")

# 4. Add mic logging
old4 = "        streams.push(mic);\n        sourceLabel = \"mic\";"
new4 = "        console.log(\"[live-coach] Mic obtained - tracks: \" + mic.getAudioTracks().length);\n        streams.push(mic);\n        sourceLabel = \"mic\";"
if old4 in content:
    content = content.replace(old4, new4)
    print("4. Mic logging: OK")
else:
    print("4. Mic logging: NOT FOUND")

# 5. Add start logging with chunk counter reset
old5 = "    setIsRecording(true);\n    sendWs({ type: \"start\", language: DEEPGRAM_LANG[language] || language });\n  }"
new5 = "    audioChunkCount.current = 0;\n    setIsRecording(true);\n    console.log(\"[live-coach] Audio capture active (source: \" + sourceLabel + \")\");\n    sendWs({ type: \"start\", language: DEEPGRAM_LANG[language] || language });\n  }"
if old5 in content:
    content = content.replace(old5, new5)
    print("5. Start logging: OK")
else:
    print("5. Start logging: NOT FOUND")
    # Try alternate pattern
    for i, line in enumerate(content.split("\n")):
        if "setIsRecording(true);" in line and "startAudio" not in line:
            print(f"  Found at line {i+1}: {line.strip()[:80]}")

# 6. Reset chunk counter on handleStart
old6 = "    setTranscript([]); setHints([]); setNotes([]); setSessionSummary(null); setShowSummary(false);"
new6 = "    setTranscript([]); setHints([]); setNotes([]); setSessionSummary(null); setShowSummary(false);\n    audioChunkCount.current = 0;"
if old6 in content:
    content = content.replace(old6, new6)
    print("6. Chunk reset on start: OK")
else:
    print("6. Chunk reset: NOT FOUND")

with open("src/components/LiveCoach.tsx", "w", encoding="utf-8") as f:
    f.write(content)
print("Done")
