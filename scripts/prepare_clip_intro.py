"""Build deterministic toy CLIP values and local narration; no network or runtime LLM.
Run with .venv/bin/python scripts/prepare_clip_intro.py.
"""
import hashlib
import json
from pathlib import Path
import sys
import wave
import numpy as np
import torch
import torch.nn.functional as F

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from tensor_lens.speech import SpeechService

SOURCE=ROOT/'tutorials/manim/clip_intro/storyboard.json'
BUILD=ROOT/'.manim-build/clip-intro'
DEST=ROOT/'tensor_lens/static/tutorial-media/clip-intro-v1'

def numeric_example():
    angles=torch.deg2rad(torch.tensor([20.,140.,260.]))
    images=torch.stack([angles.cos(),angles.sin()],1).requires_grad_()
    text_angles=angles+torch.deg2rad(torch.tensor(70.))
    texts=torch.stack([text_angles.cos(),text_angles.sin()],1).requires_grad_()
    optimizer=torch.optim.Adam([images,texts],lr=.035)
    target=torch.arange(3)
    history=[]
    for step in range(81):
        u,v=F.normalize(images,dim=1),F.normalize(texts,dim=1)
        similarity=u@v.T
        logits=4*similarity
        image_loss=F.cross_entropy(logits,target)
        text_loss=F.cross_entropy(logits.T,target)
        loss=(image_loss+text_loss)/2
        history.append({'step':step,'images':u.detach().tolist(),'texts':v.detach().tolist(),
            'similarity':similarity.detach().tolist(),'probabilities':logits.softmax(1).detach().tolist(),
            'image_loss':image_loss.item(),'text_loss':text_loss.item(),'loss':loss.item()})
        if step<80:
            optimizer.zero_grad();loss.backward();optimizer.step()
    final=history[-1]
    query=F.normalize(torch.tensor(final['images'][0])+torch.tensor([.04,-.03]),dim=0)
    probs=(4*(query@torch.tensor(final['texts']).T)).softmax(0)
    return {'kind':'illustrative two-dimensional vectors, not pretrained CLIP outputs','scale':4,
            'labels':['cat','sailboat','tree'],'history':history,'query':query.tolist(),'inference_probabilities':probs.tolist()}

def main():
    BUILD.mkdir(parents=True,exist_ok=True);DEST.mkdir(parents=True,exist_ok=True)
    story=json.loads(SOURCE.read_text());(BUILD/'numbers.json').write_text(json.dumps(numeric_example(),indent=2)+'\n')
    speech=SpeechService(timeout=120);timeline=[];overall=0
    try:
        for scene in story['scenes']:
            clips=[];cursor=.55;cues=[]
            for i,text in enumerate(scene['cues']):
                digest=hashlib.sha256((story['voice']+text).encode()).hexdigest()[:16]
                cache=BUILD/f'voice-{digest}.wav'
                if not cache.exists():cache.write_bytes(speech.generate({'text':text,'voice':story['voice']}))
                with wave.open(str(cache),'rb') as wav:
                    assert wav.getframerate()==24000 and wav.getnchannels()==1
                    audio=np.frombuffer(wav.readframes(wav.getnframes()),dtype=np.int16).copy()
                # Retain consonants and breaths; trim only long quiet margins.
                nz=np.flatnonzero(np.abs(audio.astype(np.int32))>100)
                if len(nz):audio=audio[max(0,nz[0]-2400):min(len(audio),nz[-1]+3600)]
                duration=len(audio)/24000
                cues.append({'start':cursor,'end':cursor+duration,'text':text})
                clips.extend([audio,np.zeros(7200,dtype=np.int16)])
                cursor+=duration+.3
            data=np.concatenate([np.zeros(13200,dtype=np.int16),*clips,np.zeros(15600,dtype=np.int16)])
            duration=len(data)/24000
            with wave.open(str(BUILD/(scene['id']+'.wav')),'wb') as wav:
                wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(24000);wav.writeframes(data.tobytes())
            timeline.append({**scene,'start':overall,'duration':duration,'cues':cues})
            overall+=duration
            print(f"{scene['id']}: {duration:.2f}s",flush=True)
    finally:speech.close()
    result={'title':story['title'],'duration':overall,'scenes':timeline,'sources':story['sources']}
    (BUILD/'timing.json').write_text(json.dumps(result,indent=2)+'\n')
    print(f'Total narration: {overall:.2f}s',flush=True)

if __name__=='__main__':main()
