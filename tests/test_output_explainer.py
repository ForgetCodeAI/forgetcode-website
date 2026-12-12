import unittest
from tensor_lens.lesson import Lesson
from tensor_lens.server import Session


class OutputExplainerTests(unittest.TestCase):
    def test_import_aliases_and_members_are_described(self):
        notes = Lesson('import torch as th\nfrom torch import tensor as T\n').public()
        self.assertEqual(notes[0]['animation']['operations'][0]['bindings'], [{'name':'torch','local':'th'}])
        self.assertEqual(notes[1]['animation']['operations'][0]['module'], 'torch')
        self.assertEqual(notes[1]['animation']['operations'][0]['bindings'], [{'name':'tensor','local':'T'}])

    def test_chained_unsqueeze_and_repeat_are_both_recognized(self):
        op = Lesson('batched = volume.unsqueeze(0).repeat(2, 1, 1, 1)').at(1)['animation']['operations']
        self.assertEqual([o['kind'] for o in op], ['unsqueeze','repeat'])
        self.assertEqual([o['source'] for o in op], ['volume','volume'])
        self.assertEqual(op[1]['args'], [2,1,1,1])

    def test_print_preview_does_not_evaluate_arguments(self):
        op = Lesson('print(dangerous(), end="!")').at(1)['animation']['operations'][0]
        self.assertEqual(op['kind'], 'print')
        self.assertEqual(op['arguments'], ['dangerous()'])

    def test_captured_output_preserves_separator_end_and_source_line(self):
        s=Session();self.addCleanup(s.stop)
        before=s.command({'action':'start','code':'a=3\nprint("value", a, sep="=", end="!")\nprint("done")\n'})
        self.assertEqual(before['output_events'], [])
        result=s.command({'action':'run_to','target_line':2})
        self.assertEqual(''.join(e['text'] for e in result['output_events'] if e['line']==2),'value=3!')
        self.assertFalse(any(e['line']==3 for e in result['output_events']))
        result=s.command({'action':'continue'})
        self.assertEqual(''.join(e['text'] for e in result['output_events'] if e['line']==3),'done\n')

    def test_empty_output_and_non_stdout_stream(self):
        s=Session();self.addCleanup(s.stop)
        s.command({'action':'start','code':'import io\nprint("", end="")\nstream=io.StringIO()\nprint("private",file=stream)\n'})
        result=s.command({'action':'continue'})
        self.assertTrue(any(e['line']==2 for e in result['output_events']))
        self.assertFalse(any(e['line']==4 for e in result['output_events']))
        self.assertEqual(result['output'], '')
