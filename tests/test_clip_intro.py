import importlib.util
import json
from pathlib import Path
import re
import shutil
import subprocess
import unittest
from tensor_lens.server import Handler

ROOT=Path(__file__).resolve().parents[1]
DEST=ROOT/'tensor_lens/static/tutorial-media/clip-intro-v1'

class ClipIntroTests(unittest.TestCase):
    def test_delivered_video_has_audio_full_hd_and_matching_timing(self):
        if not shutil.which('ffprobe'):self.skipTest('ffprobe not installed')
        media=json.loads((DEST/'intro.json').read_text())
        probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(DEST/'intro.mp4')]))
        video=next(s for s in probe['streams'] if s['codec_type']=='video')
        audio=next(s for s in probe['streams'] if s['codec_type']=='audio')
        self.assertEqual((video['width'],video['height']),(1920,1080))
        self.assertEqual(video['codec_name'],'h264');self.assertEqual(audio['codec_name'],'aac')
        self.assertLess(abs(float(video['duration'])-float(audio['duration'])),.15)
        self.assertLess(abs(float(probe['format']['duration'])-media['duration']),.15)
        self.assertEqual(len(media['chapters']),7)
        self.assertEqual(len(media['transcript']),7)
        library=json.loads((ROOT/'tensor_lens/static/library.json').read_text())
        self.assertEqual(next(c for c in library['collections'] if c['id']=='clip')['intro'],media)

    def test_captions_are_ordered_short_and_inside_the_video(self):
        media=json.loads((DEST/'intro.json').read_text())
        text=(DEST/'intro.vtt').read_text();self.assertTrue(text.startswith('WEBVTT'))
        def seconds(t):
            h,m,s=t.split(':');return int(h)*3600+int(m)*60+float(s)
        previous=0;count=0
        for block in text.split('\n\n')[1:]:
            lines=block.strip().splitlines()
            if not lines:continue
            start,end=map(seconds,lines[0].split(' --> '))
            self.assertGreaterEqual(start,previous);self.assertGreater(end,start);self.assertLessEqual(end,media['duration'])
            self.assertLessEqual(len(' '.join(lines[1:])),44)
            previous=end;count+=1
        self.assertGreater(count,40)

    def test_video_captions_and_metadata_routes_support_correct_mime_and_ranges(self):
        handler=Handler.__new__(Handler)
        handler.respond=lambda status,data,content_type='application/json',headers=None,head=False:(status,data,content_type,headers,head)
        for name,content_type in [('intro.mp4','video/mp4'),('poster.jpg','image/jpeg'),('intro.vtt','text/vtt; charset=utf-8'),('intro.json','application/json; charset=utf-8')]:
            handler.headers={};result=handler.serve_tutorial_media('/tutorial-media/clip-intro-v1/'+name)
            self.assertEqual(result[0],200);self.assertEqual(result[2],content_type)
        handler.headers={'Range':'bytes=0-1023'};result=handler.serve_tutorial_media('/tutorial-media/clip-intro-v1/intro.mp4')
        self.assertEqual(result[0],206);self.assertEqual(len(result[1]),1024)
        self.assertEqual(handler.serve_tutorial_media('/tutorial-media/clip-intro-v1/../server.py')[0],404)

    def test_numbers_are_computed_from_normalized_vectors_and_symmetric_loss(self):
        import torch
        import torch.nn.functional as F
        spec=importlib.util.spec_from_file_location('clip_prepare',ROOT/'scripts/prepare_clip_intro.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        data=module.numeric_example();first,last=data['history'][0],data['history'][-1]
        self.assertLess(last['loss'],first['loss']/10)
        for frame in (first,last):
            u,v=torch.tensor(frame['images']),torch.tensor(frame['texts'])
            self.assertTrue(torch.allclose(u.norm(dim=1),torch.ones(3),atol=1e-6))
            self.assertTrue(torch.allclose(v.norm(dim=1),torch.ones(3),atol=1e-6))
            self.assertTrue(torch.allclose(u@v.T,torch.tensor(frame['similarity']),atol=1e-6))
            logits=data['scale']*(u@v.T);target=torch.arange(3)
            expected=(F.cross_entropy(logits,target)+F.cross_entropy(logits.T,target))/2
            self.assertAlmostEqual(frame['loss'],expected.item(),places=6)
        self.assertAlmostEqual(sum(data['inference_probabilities']),1,places=6)
        self.assertEqual(max(range(3),key=lambda i:data['inference_probabilities'][i]),0)
