"""Render the CLIP intro, mux narration, and emit captions/chapters/poster.
.venv-manim/bin/python scripts/render_clip_intro.py [--draft] [scene-id ...]
Drafts: 960×540, 15fps. Delivery: 1920×1080, 30fps, H264/AAC, fast start.
"""
import importlib.util
import json
import math
from pathlib import Path
import subprocess
import sys
import textwrap
from manim import tempconfig

ROOT=Path(__file__).resolve().parents[1];BUILD=ROOT/'.manim-build/clip-intro'
DEST=ROOT/'tensor_lens/static/tutorial-media/clip-intro-v1'
SCENES={'pairs':'Pairs','encoders':'Encoders','space':'SharedSpace','matrix':'Similarities','loss':'ContrastiveLoss','inference':'Inference','outro':'Outro'}
def run(*args):return subprocess.run(args,check=True)
def timestamp(seconds):
    ms=round(seconds*1000);return f'{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d}.{ms%1000:03d}'
def main():
    draft='--draft' in sys.argv;chosen=[] if '--assemble' in sys.argv else ([s for s in sys.argv[1:] if not s.startswith('--')] or list(SCENES))
    assert all(s in SCENES for s in chosen)
    spec=importlib.util.spec_from_file_location('clip_intro',ROOT/'tutorials/manim/clip_intro/scenes.py');mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    timeline=json.loads((BUILD/'timing.json').read_text());width,height,fps=(960,540,15) if draft else (1920,1080,30)
    target=BUILD/('draft' if draft else 'final');target.mkdir(parents=True,exist_ok=True)
    config={'media_dir':str(BUILD/('draft-raw' if draft else 'final-raw')),'pixel_width':width,'pixel_height':height,'frame_width':16,'frame_height':9,'frame_rate':fps,'write_to_movie':True,'format':'mp4','disable_caching':True,'verbosity':'WARNING'}
    for key in chosen:
        with tempconfig({**config,'output_file':key}):
            scene=getattr(mod,SCENES[key])();scene.render();raw=scene.renderer.file_writer.movie_file_path
        duration=math.ceil(next(s for s in timeline['scenes'] if s['id']==key)['duration']*fps)/fps
        run('ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(raw),'-i',str(BUILD/(key+'.wav')),'-map','0:v:0','-map','1:a:0','-vf','tpad=stop_mode=clone:stop_duration=0.1','-af','apad','-t',str(duration),'-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-ar','48000','-movflags','+faststart',str(target/(key+'.mp4')))
        print(f'Rendered {key} at {width}×{height}',flush=True)
    if draft or (chosen and len(chosen)!=len(SCENES)):return
    clips=[target/(s+'.mp4') for s in SCENES];concat=BUILD/'concat.txt';concat.write_text(''.join(f"file '{p}'\n" for p in clips))
    run('ffmpeg','-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',str(concat),'-c:v','copy','-af','loudnorm=I=-16:TP=-1.5:LRA=9','-c:a','aac','-b:a','160k','-ar','48000','-movflags','+faststart',str(DEST/'intro.mp4'))
    offset=0;vtt=['WEBVTT',''];chapters=[]
    for s,clip in zip(timeline['scenes'],clips):
        probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_format','-of','json',str(clip)]));duration=float(probe['format']['duration'])
        chapters.append({'title':s['title'],'start':round(offset,3),'duration':duration})
        for cue in s['cues']:
            # Short cues stay inside the reserved caption band, including phones.
            chunks=textwrap.wrap(cue['text'],width=44,break_long_words=False,break_on_hyphens=False)
            words=sum(len(chunk.split()) for chunk in chunks);elapsed=0
            for chunk in chunks:
                count=len(chunk.split());a=cue['start']+(cue['end']-cue['start'])*elapsed/words;elapsed+=count;b=cue['start']+(cue['end']-cue['start'])*elapsed/words
                vtt.extend([f"{timestamp(offset+a)} --> {timestamp(offset+b)}",chunk,''])
        offset+=duration
    (DEST/'intro.vtt').write_text('\n'.join(vtt))
    with tempconfig({**config,'write_to_movie':False,'save_last_frame':True,'output_file':'poster'}):
        poster=mod.Poster();poster.render();image=poster.renderer.file_writer.image_file_path
    run('ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(image),'-frames:v','1','-q:v','2',str(DEST/'poster.jpg'))
    meta={'id':'clip-intro-v1','title':'How CLIP works','src':'/tutorial-media/clip-intro-v1/intro.mp4','poster':'/tutorial-media/clip-intro-v1/poster.jpg','captions':'/tutorial-media/clip-intro-v1/intro.vtt','duration':round(offset,3),'chapters':chapters,'sources':timeline['sources'],'transcript':[{'title':s['title'],'text':' '.join(c['text'] for c in s['cues'])} for s in timeline['scenes']],'note':'Computed toy vectors and probabilities. No pretrained CLIP inference.'}
    (DEST/'intro.json').write_text(json.dumps(meta,indent=2)+'\n')
    library_path=ROOT/'tensor_lens/static/library.json';library=json.loads(library_path.read_text());next(c for c in library['collections'] if c['id']=='clip')['intro']=meta;library_path.write_text(json.dumps(library,indent=2,ensure_ascii=False)+'\n')
    print(f'Published intro: {offset:.2f}s',flush=True)
if __name__=='__main__':main()
