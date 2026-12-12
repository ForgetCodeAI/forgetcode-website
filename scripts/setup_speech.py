"""Download only the three files required for Kitten Nano 0.8 inference."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from tensor_lens.speech import CACHE, MODEL_ID
from huggingface_hub import snapshot_download

if __name__ == '__main__':
    path = snapshot_download(MODEL_ID, cache_dir=str(CACHE),
                             allow_patterns=['config.json', 'voices.npz', '*.onnx'])
    print(f'Kitten TTS 0.8 cached at {path}')
