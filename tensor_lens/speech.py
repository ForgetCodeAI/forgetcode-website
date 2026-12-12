"""Local Kitten TTS service; isolated inference, bounded requests, in-memory cache."""
import base64
from collections import OrderedDict
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import select
import subprocess
import sys
import threading

MODEL_ID = "KittenML/kitten-tts-nano-0.8-fp32"
CACHE = Path(os.environ.get('TENSOR_LENS_MODEL_CACHE', Path(__file__).resolve().parent.parent / '.tensor-lens' / 'models'))
VOICES = ('Jasper', 'Bella', 'Luna', 'Bruno', 'Rosie', 'Hugo', 'Kiki', 'Leo')


class SpeechService:
    def __init__(self, timeout=120):
        self.timeout = timeout
        self.process = None
        self.lock = threading.Lock()
        self.cache = OrderedDict()
        self.cache_bytes = 0

    def available(self):
        installed = importlib.util.find_spec('kittentts') is not None
        ready = installed and any(CACHE.glob('models--KittenML--kitten-tts-nano-0.8-fp32/snapshots/*/kitten_tts_nano_v0_8.onnx'))
        return {'available': bool(ready), 'engine': 'Kitten TTS 0.8', 'voices': VOICES,
                'message': 'Local voice ready' if ready else 'Kitten model not installed. Use system voice or run scripts/setup_speech.py.'}

    def close(self):
        if self.process:
            self.process.kill()
            self.process.wait()
            self.process.stdin.close()
            self.process.stdout.close()
            self.process = None

    def generate(self, payload):
        text = payload.get('text', '')
        voice = payload.get('voice', 'Jasper')
        if not isinstance(text, str) or not text.strip() or len(text) > 1600:
            raise ValueError('Narration must contain 1–1,600 characters.')
        if voice not in VOICES:
            raise ValueError('Unknown Kitten voice.')
        key = hashlib.sha256((voice + '\0' + text).encode()).hexdigest()
        with self.lock:
            if key in self.cache:
                self.cache.move_to_end(key)
                return self.cache[key]
            if not self.available()['available']:
                raise RuntimeError(self.available()['message'])
            if not self.process or self.process.poll() is not None:
                self.close()
                env = dict(os.environ, HF_HUB_OFFLINE='1', HF_HOME=str(CACHE.parent / 'hf'),
                           PYTHONUNBUFFERED='1', TOKENIZERS_PARALLELISM='false')
                self.process = subprocess.Popen([sys.executable, '-m', 'tensor_lens.speech_worker'],
                    stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, env=env,
                    cwd=Path(__file__).resolve().parent.parent)
            try:
                self.process.stdin.write((json.dumps({'text': text, 'voice': voice}) + '\n').encode())
                self.process.stdin.flush()
                if not select.select([self.process.stdout], [], [], self.timeout)[0]:
                    raise TimeoutError('Speech generation timed out.')
                line = self.process.stdout.readline(20_000_000)
                if not line:
                    raise RuntimeError('The local voice process exited.')
                result = json.loads(line)
                if 'error' in result:
                    raise RuntimeError(result['error'])
                wav = base64.b64decode(result['wav'])
                self.cache[key] = wav
                self.cache_bytes += len(wav)
                while self.cache_bytes > 24_000_000 or len(self.cache) > 64:
                    _, old = self.cache.popitem(last=False)
                    self.cache_bytes -= len(old)
                return wav
            except (OSError, ValueError, RuntimeError) as exc:
                self.close()
                raise RuntimeError(f'Kitten speech unavailable: {exc}') from exc
