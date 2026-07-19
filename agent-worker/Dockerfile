FROM python:3.11-slim

WORKDIR /app

# System deps for onnxruntime / audio (silero) etc.
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential ffmpeg \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Pre-download the LiveKit turn-detector / VAD model files at build time
# (safe no-op if the plugin isn't used by a given service).
COPY . .

EXPOSE 8000
CMD ["uvicorn", "rag.service:app", "--host", "0.0.0.0", "--port", "8000"]
