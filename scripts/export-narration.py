"""Generate narration once, before publishing. Runtime serving needs no TTS model."""
import argparse
import hashlib
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from tensor_lens import speech
from tensor_lens.lesson import Lesson

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--model-cache',type=Path)
    args=parser.parse_args()
    if args.model_cache:
        speech.CACHE=args.model_cache.resolve()
        os.environ['TENSOR_LENS_MODEL_CACHE']=str(speech.CACHE)
    index=json.loads((ROOT/'content/index.json').read_text())
    out=ROOT/'tensor_lens/static/narration';out.mkdir(exist_ok=True)
    voice=speech.SpeechService()
    manifest={};notes={}
    try:
        for ident in index['lessons']:
            lesson=json.loads((ROOT/f'content/lessons/{ident}.json').read_text())
            source=(ROOT/'content/lessons'/lesson['codeFile']).read_text()
            notes[hashlib.sha256(source.encode()).hexdigest()]=Lesson(source).public()
            cues=[{'id':step['id']+'-cue','caption':cue['text']} for step in lesson['steps'] for cue in step.get('cues',[])]
            for step in lesson['steps']+cues:
                text=step['caption'];key=hashlib.sha256(('Jasper\0'+text).encode()).hexdigest()
                target=out/f'{key}.mp3'
                if not target.exists():
                    wav=voice.generate({'text':text,'voice':'Jasper'})
                    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
                        f.write(wav);f.flush()
                        subprocess.run(['ffmpeg','-v','error','-y','-i',f.name,'-codec:a','libmp3lame','-q:a','3',str(target)],check=True)
                manifest[key]=True
                print(f'{ident}: {step["id"]}',flush=True)
    finally:voice.close()
    # Default playground examples also need AST notes without starting a VM.
    import re
    script=(ROOT/'tensor_lens/static/runtime-app.js').read_text()
    examples=script.split('const EXAMPLES={',1)[1].split('\n};',1)[0]
    for _,literal in re.findall(r'(\w+):`([^`]+)`',examples):
        source=json.loads('"'+literal.replace('"','\\"')+'"')
        notes[hashlib.sha256(source.encode()).hexdigest()]=Lesson(source).public()
    (ROOT/'lib').mkdir(exist_ok=True)
    (ROOT/'lib/voice-manifest.json').write_text(json.dumps(manifest))
    (ROOT/'lib/lesson-notes.json').write_text(json.dumps(notes))

if __name__=='__main__':main()
