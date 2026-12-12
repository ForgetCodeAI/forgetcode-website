import json
import math
from pathlib import Path
import unittest
from tensor_lens.server import Session, SessionPool

ROOT = Path(__file__).parents[1]
LESSONS = json.loads((ROOT / 'tensor_lens/static/tutorials.json').read_text())['tutorials']

class ArticlePlayerTests(unittest.TestCase):
    def test_two_embeds_have_independent_workers_and_lifetimes(self):
        pool = SessionPool(limit=2)
        self.addCleanup(pool.close_all)
        a, b = pool.create(), pool.create()
        pool.get(a).command({'action':'start','code':'x = 11\nprint(x)\n'})
        pool.get(b).command({'action':'start','code':'x = 22\nprint(x)\n'})
        self.assertEqual(pool.get(a).command({'action':'continue'})['output'].strip(), '11')
        with self.assertRaises(RuntimeError): pool.create()
        pool.close(a)
        with self.assertRaises(ValueError): pool.get(a)
        self.assertEqual(pool.get(b).command({'action':'continue'})['output'].strip(), '22')
        self.assertNotEqual(pool.create(), a)

    def test_clip_lessons_bind_to_real_events_and_loss_matches_manual_objective(self):
        for lesson in [x for x in LESSONS if x['id'].startswith('clip-')]:
            with self.subTest(lesson=lesson['id']):
                session = Session(timeout=30)
                try:
                    session.command({'action':'start','code':lesson['code']})
                    state = session.command({'action':'continue'})
                    self.assertEqual(state['status'], 'finished', state.get('error'))
                    events = state['trace']['events']
                    for step in lesson['steps']:
                        matches = [e for e in events if e['line']==step['line'] and (e.get('op')==step['op'] if 'op' in step else e['kind']==step['kind'])]
                        self.assertGreater(len(matches), step['occurrence'], step['id'])
                    if lesson['id']=='clip-loss':
                        logits = session.command({'action':'inspect','expression':'logits'})['inspection']['values']
                        def cross_entropy(rows):
                            return sum(math.log(sum(math.exp(v) for v in row))-row[i] for i,row in enumerate(rows))/len(rows)
                        expected=(cross_entropy(logits)+cross_entropy(list(zip(*logits))))/2
                        final = next(e for e in events if e['line']==18 and e.get('op')=='aten.div.Tensor')['outputs'][0]['values'][0][0]
                        self.assertAlmostEqual(final,expected,places=6)
                        self.assertGreater(final,0)
                finally: session.stop()

    def test_recorded_layers_are_bounded_and_frozen_before_mutation(self):
        session = Session(timeout=30)
        self.addCleanup(session.stop)
        session.command({'action':'start','code':'import torch\nx=torch.arange(120.).reshape(5,4,6)\nx.add_(1000)\ny=x.transpose(1,2)\n'})
        state = session.command({'action':'continue'})
        self.assertEqual(state['status'],'finished')
        events=state['trace']['events']
        before=next(e for e in events if e.get('op')=='aten.view.default')['outputs'][0]
        after=next(e for e in events if e.get('op')=='aten.add_.Tensor')['outputs'][0]
        self.assertEqual(before['depth_axis'],0)
        self.assertEqual(len(before['layers']),3)
        self.assertEqual(sum(len(r) for layer in before['layers'] for r in layer['values']),48)
        self.assertEqual(before['layers'][1]['values'][0][0],24.)
        self.assertEqual(after['layers'][1]['values'][0][0],1024.)
        self.assertEqual(before['layers'][1]['values'][0][0],24.)
