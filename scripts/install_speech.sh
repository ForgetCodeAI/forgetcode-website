#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .tensor-lens
export UV_CACHE_DIR="$PWD/.tensor-lens/uv-cache"
export HF_HOME="$PWD/.tensor-lens/hf"
wheel_dir=$(mktemp -d)
trap 'rm -rf "$wheel_dir"' EXIT
curl --fail -L https://github.com/KittenML/KittenTTS/releases/download/0.8/kittentts-0.8.0-py3-none-any.whl -o "$wheel_dir/release.whl"
# The official 0.8 release currently embeds package version 0.1.0.
# Match the wheel filename to its metadata without modifying the wheel contents.
wheel_path=$(.venv/bin/python - "$wheel_dir/release.whl" <<'PY'
import email, pathlib, sys, zipfile
path = pathlib.Path(sys.argv[1])
with zipfile.ZipFile(path) as wheel:
    metadata = email.message_from_bytes(wheel.read(next(n for n in wheel.namelist() if n.endswith('.dist-info/METADATA'))))
version = metadata['Version']
if not version or any(c not in '0123456789.abrcpostdev+-' for c in version):
    raise ValueError('Unexpected package version')
renamed = path.with_name(f'kittentts-{version}-py3-none-any.whl')
path.rename(renamed)
print(renamed)
PY
)
uv pip install --python .venv/bin/python "$wheel_path"
.venv/bin/python scripts/setup_speech.py
