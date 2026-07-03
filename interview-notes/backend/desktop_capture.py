"""
Desktop System Audio Capture (Windows WASAPI Loopback)

Captures system audio output (what you hear through speakers/headphones)
and streams it to the Interview Notes backend for transcription.

Fixes from v0.1:
  - --language argument for multilingual support (Bug #4)
  - Background reader for server messages (Bug #1)
  - stream variable scoping fix (Bug #3)
  - Better error handling for device setup

Usage:
    # List available audio devices
    python desktop_capture.py --list-devices

    # Capture with auto-detected device (English)
    python desktop_capture.py

    # Capture with specific language
    python desktop_capture.py --language pt

    # Capture from a specific device
    python desktop_capture.py --device 3 --language es

    # Full options
    python desktop_capture.py --device 3 --language fr --server ws://localhost:8000/ws

Requirements:
    pip install sounddevice numpy websockets

How it works:
    1. Finds WASAPI loopback device (captures system audio)
    2. Resamples to 16kHz mono 16-bit PCM
    3. Connects to backend WebSocket
    4. Streams audio chunks in real time
    5. Reads server messages in background (transcript confirmations, errors)
"""

import argparse
import asyncio
import json
import logging
import queue
import sys
import time
from typing import Optional

import numpy as np

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger("desktop-capture")

try:
    import sounddevice as sd
except ImportError:
    logger.error("sounddevice not installed. Run: pip install sounddevice numpy")
    sys.exit(1)

try:
    import websockets
except ImportError:
    logger.error("websockets not installed. Run: pip install websockets")
    sys.exit(1)

# Supported languages
SUPPORTED_LANGUAGES = ["en", "pt", "es", "fr"]


def list_devices():
    """Print all audio devices with WASAPI loopback devices highlighted."""
    print("\n=== Audio Devices ===\n")
    devices = sd.query_devices()
    hostapis = sd.query_hostapis()

    for i, host in enumerate(hostapis):
        print(f"Host API {i}: {host['name']}")

    print()

    for i, dev in enumerate(devices):
        host_name = hostapis[dev['hostapi']]['name'] if dev['hostapi'] < len(hostapis) else "?"
        is_loopback = "WASAPI" in host_name and dev['max_input_channels'] > 0
        marker = " ← LOOPBACK (use this)" if is_loopback else ""
        print(
            f"  [{i}] {dev['name']:<50s} "
            f"in:{dev['max_input_channels']} out:{dev['max_output_channels']} "
            f"sr:{int(dev['default_samplerate'])} "
            f"({host_name}){marker}"
        )

    print("\nUse a device marked LOOPBACK to capture system audio.\n")


async def read_server_messages(ws, running_flag: list):
    """
    Background task: read messages from the server and log them.
    Prevents server send buffer from filling up (Bug #1 fix).
    """
    try:
        while running_flag[0]:
            try:
                raw = await asyncio.wait_for(ws.recv(), timeout=1.0)
                try:
                    msg = json.loads(raw)
                    msg_type = msg.get("type", "")
                    if msg_type == "error":
                        logger.error(f"Server error: {msg.get('message', raw)}")
                    elif msg_type == "status":
                        logger.info(f"Server status: {msg.get('state', raw)}")
                    elif msg_type == "language_set":
                        logger.info(f"Language: {msg.get('language_name', '?')}")
                    # Transcripts, notes, etc. are silently consumed
                except json.JSONDecodeError:
                    logger.debug(f"Server: {raw[:100]}")
            except asyncio.TimeoutError:
                continue
            except websockets.exceptions.ConnectionClosed:
                logger.info("Server closed connection")
                running_flag[0] = False
                break
    except asyncio.CancelledError:
        pass
    except Exception as e:
        logger.debug(f"Reader stopped: {e}")


async def capture_and_stream(
    device_id: int,
    server_url: str,
    language: str = "en",
    job_context: str = "",
    sample_rate: int = 16000,
    block_size: int = 3200,  # 200ms at 16kHz
):
    """
    Capture system audio and stream to the backend WebSocket.
    """
    logger.info(f"Connecting to {server_url} (language: {language})...")

    stream = None  # Bug #3 fix: initialize before try block
    running_flag = [True]  # mutable flag shared with reader task

    try:
        async with websockets.connect(server_url, max_size=2**24) as ws:
            logger.info("Connected to server")

            # Send start with context AND language
            await ws.send(json.dumps({
                "type": "start",
                "language": language,
                "job_context": job_context,
                "source": "desktop_capture",
            }))

            # Wait for server confirmation (first response)
            response = await ws.recv()
            try:
                resp_data = json.loads(response)
                logger.info(f"Server response: {resp_data.get('type', response)}")
            except json.JSONDecodeError:
                logger.info(f"Server: {response[:100]}")

            # Bug #1 fix: start background reader to consume server messages
            reader_task = asyncio.create_task(read_server_messages(ws, running_flag))

            # Audio queue (callback → async send)
            audio_queue: queue.Queue = queue.Queue()

            def audio_callback(indata, frames, time_info, status):
                """Called by sounddevice for each audio block."""
                if status:
                    logger.warning(f"Audio status: {status}")
                if not running_flag[0]:
                    return

                # Convert to mono (mean across channels)
                if indata.shape[1] >= 2:
                    mono = np.mean(indata, axis=1, dtype=np.float32)
                else:
                    mono = indata[:, 0].astype(np.float32)

                # Clamp and convert to 16-bit PCM
                mono = np.clip(mono, -1.0, 1.0)
                pcm = (mono * 32767).astype(np.int16)
                audio_queue.put_nowait(pcm.tobytes())

            # Open the loopback stream
            logger.info(f"Opening device {device_id} at {sample_rate}Hz...")
            stream = sd.InputStream(
                device=device_id,
                channels=2,  # WASAPI loopback is stereo
                samplerate=sample_rate,
                blocksize=block_size,
                callback=audio_callback,
                dtype=np.float32,
            )
            stream.start()
            logger.info("Capturing system audio. Press Ctrl+C to stop.")

            # Send audio from queue to WebSocket
            last_status = time.time()
            bytes_sent = 0

            while running_flag[0]:
                try:
                    chunk = audio_queue.get(timeout=0.1)
                    await ws.send(chunk)
                    bytes_sent += len(chunk)

                    now = time.time()
                    if now - last_status > 5.0:
                        logger.info(
                            f"Streaming... ({bytes_sent / 32000:.0f}s audio sent, "
                            f"queue: {audio_queue.qsize()})"
                        )
                        last_status = now

                except queue.Empty:
                    continue
                except websockets.exceptions.ConnectionClosed:
                    logger.info("Server connection closed")
                    running_flag[0] = False
                    break
                except Exception as e:
                    logger.error(f"Send error: {e}")
                    break

            # Cleanup reader
            reader_task.cancel()
            try:
                await reader_task
            except asyncio.CancelledError:
                pass

            total_sec = bytes_sent / 32000
            logger.info(f"Capture finished. Total audio: {total_sec:.0f}s")

    except KeyboardInterrupt:
        logger.info("Stopped by user")
        running_flag[0] = False
    except Exception as e:
        logger.error(f"Error: {e}")
    finally:
        running_flag[0] = False
        if stream is not None:
            try:
                stream.stop()
                stream.close()
            except Exception as e:
                logger.warning(f"Error closing stream: {e}")


def main():
    parser = argparse.ArgumentParser(
        description="Capture system audio and stream to Interview Notes backend"
    )
    parser.add_argument(
        "--list-devices",
        action="store_true",
        help="List audio devices and exit",
    )
    parser.add_argument(
        "--device",
        type=int,
        default=None,
        help="Audio device ID to capture from",
    )
    parser.add_argument(
        "--server",
        type=str,
        default="ws://localhost:8000/ws",
        help="Backend WebSocket URL",
    )
    parser.add_argument(
        "--language",
        type=str,
        default="en",
        choices=SUPPORTED_LANGUAGES,
        help=f"Transcription language code. Supported: {SUPPORTED_LANGUAGES}",
    )
    parser.add_argument(
        "--context",
        type=str,
        default="",
        help="Job description or interview context",
    )
    parser.add_argument(
        "--sample-rate",
        type=int,
        default=16000,
        help="Target sample rate in Hz (default: 16000)",
    )
    args = parser.parse_args()

    if args.list_devices:
        list_devices()
        return

    # Auto-detect loopback device if not specified
    device_id = args.device
    if device_id is None:
        devices = sd.query_devices()
        hostapis = sd.query_hostapis()
        wasapi_hostapi = None
        for i, host in enumerate(hostapis):
            if "WASAPI" in host["name"]:
                wasapi_hostapi = i
                break

        if wasapi_hostapi is None:
            logger.error(
                "No WASAPI host API found. "
                "On Windows, system audio capture requires WASAPI.\n"
                "Run with --list-devices to see available devices."
            )
            sys.exit(1)

        for i, dev in enumerate(devices):
            if dev["hostapi"] == wasapi_hostapi and dev["max_input_channels"] > 0:
                device_id = i
                logger.info(f"Auto-selected loopback device [{device_id}]: {dev['name']}")
                break

        if device_id is None:
            logger.error(
                "No WASAPI loopback device found. "
                "Try enabling 'Stereo Mix' in Windows Sound settings, "
                "or run with --list-devices to see options."
            )
            sys.exit(1)

    asyncio.run(capture_and_stream(
        device_id=device_id,
        server_url=args.server,
        language=args.language,
        job_context=args.context,
        sample_rate=args.sample_rate,
    ))


if __name__ == "__main__":
    main()
