import unittest
from tensor_lens.server import Session
from tensor_lens.lesson import Lesson


class RunToTests(unittest.TestCase):
    def setUp(self):
        self.s = Session()
        self.addCleanup(self.s.stop)

    def start(self, code):
        return self.s.command({'action': 'start', 'code': code})

    def run_to(self, line, breakpoints=None):
        return self.s.command({'action': 'run_to', 'target_line': line, 'breakpoints': breakpoints or []})

    def test_runs_through_assignment_and_stops_before_next_side_effect(self):
        self.start('a=2\nb=a*3\nc=b+9\n')
        result = self.run_to(2)
        self.assertEqual(result['line'], 3)
        self.assertEqual(result['reason'], 'target complete')
        self.assertEqual(self.s.command({'action': 'inspect', 'expression': 'b'})['inspection']['value'], '6')
        self.assertIn('NameError', self.s.command({'action': 'inspect', 'expression': 'c'})['error'])

    def test_current_assignment_executes_once(self):
        self.start('n=0\nn+=1\nprint(n)\n')
        self.s.command({'action': 'next'})
        result = self.run_to(2)
        self.assertEqual(result['line'], 3)
        self.assertEqual(self.s.command({'action':'inspect','expression':'n'})['inspection']['value'], '1')

    def test_respects_breakpoints_before_target_and_inside_calls(self):
        self.start('def f():\n x=7\n return x\ny=f()\nz=9\n')
        result = self.run_to(4, [2])
        self.assertEqual(result['reason'], 'breakpoint')
        self.assertEqual(result['line'], 2)

    def test_final_local_assignment_is_inspectable_before_scope_exits(self):
        self.start('def f():\n x=7\nf()\n')
        result = self.run_to(2)
        self.assertEqual(result['reason'], 'target complete')
        self.assertIsNone(result['line'])
        self.assertEqual(self.s.command({'action':'inspect','expression':'x'})['inspection']['value'], '7')
        self.assertEqual(self.s.command({'action':'continue'})['status'], 'finished')

    def test_unreached_branch_does_not_fabricate_a_result(self):
        self.start('if False:\n x=7\ny=1\n')
        result = self.run_to(2)
        self.assertEqual(result['status'], 'finished')
        self.assertNotEqual(result['reason'], 'target complete')

    def test_error_is_not_reported_as_a_completed_assignment(self):
        self.start('x=1/0\ny=2\n')
        result = self.run_to(1)
        self.assertEqual(result['status'], 'error')
        self.assertNotEqual(result['reason'], 'target complete')

    def test_call_returns_before_result_is_shown(self):
        self.start('def f():\n return 8\nx=f()\ny=x+1\n')
        result = self.run_to(3)
        self.assertEqual(result['line'], 4)
        self.assertEqual(self.s.command({'action':'inspect','expression':'x'})['inspection']['value'], '8')

    def test_slice_recipes_keep_index_and_range_semantics(self):
        notes = Lesson('a=volume[0]\nb=volume[:, :, 1]\nc=volume[::-1]\n').public()
        self.assertEqual(notes[0]['animation']['operations'][0]['selectors'], [{'type':'index','index':0}])
        self.assertEqual(notes[1]['animation']['operations'][0]['selectors'][2], {'type':'index','index':1})
        self.assertEqual(notes[2]['animation']['operations'][0]['selectors'][0]['bounds'], [None,None,-1])
