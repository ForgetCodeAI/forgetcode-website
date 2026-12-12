import hashlib
import json
from pathlib import Path
import unittest
from tensor_lens.server import Handler, Session

ROOT = Path(__file__).resolve().parents[1]
LESSON = json.loads((ROOT/'tensor_lens/static/tutorials.json').read_text())['tutorials'][0]


class ManimMediaTests(unittest.TestCase):
    def request(self, path, byte_range=None, head=False):
        handler = Handler.__new__(Handler)
        handler.headers = {'Range': byte_range} if byte_range else {}
        handler.respond = lambda status, data, content_type='application/json', headers=None, head=False: (status, data, content_type, headers, head)
        return handler.serve_tutorial_media(path, head)

    def test_assets_match_the_exact_authored_source_and_support_byte_seeking(self):
        digest = hashlib.sha256(LESSON['code'].encode()).hexdigest()
        for step in LESSON['steps']:
            with self.subTest(step=step['id']):
                media = step['media']
                self.assertEqual(media['source_sha256'], digest)
                self.assertGreater(media['duration'], 9)
                self.assertLessEqual(media['duration'], 10.1)
                full = self.request(media['src'])
                self.assertEqual(full[0], 200)
                self.assertEqual(full[2], 'video/mp4')
                self.assertIn(b'ftyp', full[1][:32])
                chunk = self.request(media['src'], 'bytes=0-1')
                self.assertEqual(chunk[0], 206)
                self.assertEqual(chunk[1], full[1][:2])
                self.assertEqual(chunk[3]['Content-Range'], f'bytes 0-1/{len(full[1])}')
                suffix = self.request(media['src'], 'bytes=-16')
                self.assertEqual(suffix[1], full[1][-16:])
                self.assertEqual(self.request(media['src'], 'bytes=999999999-')[0], 416)
                self.assertEqual(self.request(media['src'], 'bytes=0-1,4-5')[0], 416)
                self.assertTrue(self.request(media['src'], head=True)[4])
                self.assertEqual(self.request(media['poster'])[2], 'image/jpeg')

    def test_media_route_never_resolves_arbitrary_files(self):
        for path in ['/tutorial-media/../../server.py', '/tutorial-media/volume-v1/missing.mp4', '/tutorial-media/%2e%2e/secret.mp4', '/etc/passwd']:
            self.assertEqual(self.request(path)[0], 404)

    def test_authored_steps_bind_to_executed_values_and_both_selections(self):
        session=Session(timeout=30)
        self.addCleanup(session.stop)
        session.command({'action':'start','code':LESSON['code']})
        state=session.command({'action':'continue'})
        self.assertEqual(state['status'],'finished')
        events=state['trace']['events']
        bound={}
        for step in LESSON['steps']:
            matches=[e for e in events if e['line']==step['line'] and (e.get('op')==step['op'] if 'op' in step else e['kind']==step['kind'])]
            bound[step['id']]=matches[step['occurrence']]
        self.assertEqual(bound['reshape']['outputs'][0]['shape'],[2,3,4])
        self.assertEqual(bound['layer']['outputs'][0]['shape'],[3,4])
        self.assertEqual(bound['row']['outputs'][0]['values'],[[16,17,18,19]])
        self.assertEqual(bound['slice']['outputs'][0]['shape'],[2,3,2])
        self.assertEqual(bound['transpose']['outputs'][0]['shape'],[2,4,3])
        self.assertIn('[ 0,  4,  8]',bound['output']['text'])


if __name__=='__main__':unittest.main()
