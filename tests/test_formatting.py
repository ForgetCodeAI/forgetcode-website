import ast
import unittest
from tensor_lens.formatting import format_python
from tensor_lens.lesson import Lesson


class FormattingTests(unittest.TestCase):
    def test_formats_without_changing_meaning_or_source_notes(self):
        source = '# explain: Make a small matrix.\nx=torch.arange(12).reshape(3,4)\n'
        result = format_python(source, [2])
        self.assertEqual(result['code'], '# explain: Make a small matrix.\nx = torch.arange(12).reshape(3, 4)\n')
        self.assertEqual(ast.dump(ast.parse(source)), ast.dump(ast.parse(result['code'])))
        self.assertEqual(Lesson(result['code']).at(2)['text'], 'Make a small matrix.')
        self.assertEqual(result['breakpoints'], [2])

    def test_breakpoints_follow_statements_after_blank_lines_inserted(self):
        source = 'def f(x):\n return x+1\ny=f(3)\n'
        result = format_python(source, [3])
        self.assertEqual(result['breakpoints'], [result['code'].splitlines().index('y = f(3)') + 1])
        self.assertTrue(result['changed'])
        again = format_python(result['code'], result['breakpoints'])
        self.assertFalse(again['changed'])

    def test_invalid_python_rejected_without_execution(self):
        with self.assertRaises(ValueError):
            format_python('def invalid(:\n')
        result = format_python('raise RuntimeError("This must never execute")\n')
        self.assertIn('raise RuntimeError', result['code'])

    def test_inline_note_on_wrapped_expression_remains_available(self):
        source = 'x = some_function(' + ','.join(f'argument_{i}' for i in range(12)) + ') # explain: Keep this explanation.\n'
        result = format_python(source)
        self.assertEqual(Lesson(result['code']).at(1)['text'], 'Keep this explanation.')

    def test_same_line_breakpoint_stays_on_first_statement(self):
        result = format_python('x=1;y=2\n', [1])
        self.assertEqual(result['breakpoints'], [1])


if __name__ == '__main__':
    unittest.main()
