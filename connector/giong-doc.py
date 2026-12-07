"""Tiến trình dựng giọng VieNeu chạy trên cùng máy với trò chơi."""
import base64
import io
import json
import sys

import soundfile
from vieneu import Vieneu


def main():
    voice = Vieneu(mode="v3nano")
    for line in sys.stdin:
        try:
            data = json.loads(line)
            samples = voice.infer(data["text"], voice="Mai Anh", steps=8, sway=-1)
            buffer = io.BytesIO()
            soundfile.write(buffer, samples, 24000, format="WAV", subtype="PCM_16")
            result = base64.b64encode(buffer.getvalue()).decode("ascii")
            print(json.dumps({"wav": result}), flush=True)
        except Exception:
            print('{"error":true}', flush=True)


if __name__ == "__main__":
    main()
