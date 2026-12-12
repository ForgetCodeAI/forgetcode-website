"""Render the versioned volume explainer and attach its media to the tutorial.

Run with .venv-manim/bin/python scripts/render_manim.py [scene-id ...].
Only authoring needs Manim; serving/playing the committed MP4s does not.
"""
import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import sys

from manim import tempconfig

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'tutorials/manim/volume.py'
DEST = ROOT / 'tensor_lens/static/tutorial-media/volume-v1'
SCENES = {'import':'ImportTorch', 'sequence':'Sequence', 'reshape':'Reshape',
          'layer':'SelectLayer', 'row':'SelectRow', 'slice':'SliceColumns',
          'transpose':'Transpose', 'output':'Output'}


def main():
    chosen = sys.argv[1:] or list(SCENES)
    if any(key not in SCENES for key in chosen):
        raise SystemExit('Unknown scene id. Choose: '+', '.join(SCENES))
    spec = importlib.util.spec_from_file_location('volume_scenes', SOURCE)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    DEST.mkdir(parents=True, exist_ok=True)
    manifest_path = ROOT / 'tensor_lens/static/tutorials.json'
    manifest = json.loads(manifest_path.read_text())
    tutorial = next(t for t in manifest['tutorials'] if t['id'] == 'volume')
    digest = hashlib.sha256(tutorial['code'].encode()).hexdigest()
    for key in chosen:
        with tempconfig({'media_dir':str(ROOT/'.manim-build'), 'pixel_width':960,
                         'pixel_height':720, 'frame_width':12, 'frame_height':9,
                         'frame_rate':30, 'write_to_movie':True, 'format':'mp4',
                         'disable_caching':True, 'output_file':key, 'verbosity':'WARNING'}):
            scene = getattr(module, SCENES[key])()
            scene.render()
            raw = scene.renderer.file_writer.movie_file_path
        output = DEST / (key+'.mp4')
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(raw),
                        '-an','-c:v','libx264','-crf','19','-preset','fast','-pix_fmt','yuv420p',
                        '-g','15','-keyint_min','15','-sc_threshold','0','-movflags','+faststart',str(output)],check=True)
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(output),
                        '-frames:v','1',str(DEST/(key+'.jpg'))],check=True)
        probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_format','-of','json',str(output)]))
        step=next(s for s in tutorial['steps'] if s['id']==key)
        step['media']={'renderer':'manim','src':f'/tutorial-media/volume-v1/{key}.mp4',
                       'poster':f'/tutorial-media/volume-v1/{key}.jpg',
                       'duration':float(probe['format']['duration']), 'source_sha256':digest}
        print(f'Rendered {key}: {step["media"]["duration"]} seconds',flush=True)
    manifest_path.write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')


if __name__ == '__main__':
    main()
