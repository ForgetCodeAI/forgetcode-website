"""Persistent CPU-only Kitten inference. Never downloads from the running app."""
import base64
import contextlib
import io
import json
import sys

from tensor_lens.speech import CACHE, MODEL_ID


def load_model():
    import onnxruntime
    onnxruntime.disable_telemetry_events()
    import espeakng_loader
    from phonemizer.backend.espeak.wrapper import EspeakWrapper
    EspeakWrapper.set_library(espeakng_loader.get_library_path())
    from kittentts import KittenTTS
    return KittenTTS(MODEL_ID, cache_dir=str(CACHE))


def main():
    output = sys.stdout
    model = None
    for line in sys.stdin:
        try:
            payload = json.loads(line)
            with contextlib.redirect_stdout(sys.stderr):
                if model is None:
                    model = load_model()
                import soundfile as sf
                samples = model.generate(payload['text'], voice=payload['voice'])
                wav = io.BytesIO()
                sf.write(wav, samples.reshape(-1), 24000, format='WAV', subtype='PCM_16')
            response = {'wav': base64.b64encode(wav.getvalue()).decode()}
        except Exception as exc:
            response = {'error': f'{type(exc).__name__}: {exc}'}
        output.write(json.dumps(response) + '\n')
        output.flush()


if __name__ == '__main__':
    main()
