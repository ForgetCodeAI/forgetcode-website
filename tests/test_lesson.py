import unittest
from tensor_lens.lesson import Lesson
from tensor_lens.server import Session
from tensor_lens.speech import SpeechService


class LessonTests(unittest.TestCase):
    def test_notes_are_owned_by_following_statement_and_multiline(self):
        lesson = Lesson('# explain: Build a matrix.\nx = [\n  1, 2\n]\ny = x[0]\n')
        self.assertEqual(lesson.at(2)['text'], 'Build a matrix.')
        self.assertEqual(lesson.at(3)['id'], 2)
        self.assertEqual(lesson.at(5)['origin'], 'basic')
        self.assertEqual(lesson.at(5)['targets'], ['y'])

    def test_inline_note_and_fake_comment_in_string(self):
        lesson = Lesson('x = "# explain: not a note"\ny = 2 # explain: A real note.\n')
        self.assertEqual(lesson.at(1)['origin'], 'basic')
        self.assertEqual(lesson.at(2)['text'], 'A real note.')

    def test_compound_does_not_steal_body_notes(self):
        lesson = Lesson('# explain: Define it.\ndef f():\n    # explain: Return one.\n    return 1\nf()\n')
        self.assertEqual(lesson.at(2)['text'], 'Define it.')
        self.assertEqual(lesson.at(4)['text'], 'Return one.')
        self.assertEqual(lesson.at(5)['origin'], 'basic')

    def test_step_over_skips_function_body_and_follows_result(self):
        session=Session(); self.addCleanup(session.stop)
        session.command({'action':'start','code':'def twice(x):\n    y=x*2\n    return y\na=3\nb=twice(a)\nc=b+1\n'})
        session.command({'action':'continue','breakpoints':[5]})
        result=session.command({'action':'next'})
        self.assertEqual(result['line'],6)
        self.assertEqual(result['focus'],'b')
        self.assertIn('b',result['changed'])

    def test_step_over_honors_nested_breakpoint(self):
        session=Session(); self.addCleanup(session.stop)
        session.command({'action':'start','code':'def f():\n    x=9\n    return x\ny=f()\nz=1\n'})
        session.command({'action':'continue','breakpoints':[4]})
        result=session.command({'action':'next','breakpoints':[2]})
        self.assertEqual(result['line'],2)
        self.assertEqual(result['reason'],'breakpoint')

    def test_last_assignment_and_inplace_change_are_in_context(self):
        session=Session(); self.addCleanup(session.stop)
        session.command({'action':'start','code':'import torch\nx=torch.zeros(2)\ny=torch.ones(2)\nx.add_(3)\ny = y * 2\n'})
        result=session.command({'action':'continue','breakpoints':[5]})
        self.assertEqual(result['focus'],'x')
        self.assertEqual(result['explanation']['line'],5)

    def test_animation_recipes_are_static_and_chain_in_execution_order(self):
        note = Lesson('x = torch.arange(48).reshape(3, 4, 4)').at(1)
        self.assertEqual([o['kind'] for o in note['animation']['operations']], ['arange', 'reshape'])
        self.assertEqual(note['animation']['operations'][1]['args'], [3, 4, 4])
        dynamic = Lesson('x = data.reshape(dangerous())').at(1)
        self.assertEqual(dynamic['animation']['operations'][0]['args'], [None])
        self.assertEqual(Lesson('print("reshape(3)")').at(1)['animation']['operations'][0]['kind'], 'print')
        self.assertEqual(Lesson('def f():\n    x = torch.arange(12)').at(1)['animation']['operations'][0]['kind'], 'flow')

    def test_speech_rejects_bad_inputs_before_starting(self):
        service=SpeechService(); self.addCleanup(service.close)
        for payload in [{'text':''},{'text':'a'*1601},{'text':'hello','voice':'unknown'}]:
            with self.assertRaises(ValueError): service.generate(payload)
        self.assertIsNone(service.process)


if __name__ == '__main__': unittest.main()
