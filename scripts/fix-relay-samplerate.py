"""Update relay to use sample rate from browser's start message."""
with open("ws-relay-server.mjs", "r", encoding="utf-8") as f:
    content = f.read()

# Find the connectDeepgram function and make sample_rate dynamic
# Currently uses hardcoded "16000" in URLSearchParams
old1 = '      sample_rate: "16000",'
new1 = '      sample_rate: String(sampleRate || 16000),'
content = content.replace(old1, new1)

# Add sampleRate variable and read it from start message
# Find the start message handler where language is set
old2 = '        if (msg.language && LANGUAGE_MAP[msg.language]) {\n          language = msg.language;\n        }'
new2 = '        if (msg.language && LANGUAGE_MAP[msg.language]) {\n          language = msg.language;\n        }\n        if (msg.sampleRate) {\n          sampleRate = msg.sampleRate;\n          console.log(`[client] Sample rate: ${sampleRate}Hz`);\n        }'
content = content.replace(old2, new2)

# Add sampleRate variable declaration
old3 = '  let language = "en";'
new3 = '  let language = "en";\n  let sampleRate = 16000;'
content = content.replace(old3, new3)

with open("ws-relay-server.mjs", "w", encoding="utf-8") as f:
    f.write(content)
print("Sample rate fix applied")
