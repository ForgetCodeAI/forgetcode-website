import unittest

from tensor_lens.server import Session


class DebuggerTests(unittest.TestCase):
    def setUp(self):
        self.session = Session(timeout=20)
        self.addCleanup(self.session.stop)

    def start(self, code):
        return self.session.command({"action": "start", "code": code})

    def inspect(self, expression, **options):
        return self.session.command({"action": "inspect", "expression": expression, "options": options})

    def test_pauses_before_lines_and_enters_functions(self):
        state = self.start("def square(x):\n    y = x * x\n    return y\na = 3\nb = square(a)\nprint(b)\n")
        self.assertEqual(state["line"], 1)
        self.assertEqual(state["variables"], [])
        state = self.session.command({"action": "continue", "breakpoints": [5]})
        self.assertEqual(state["line"], 5)
        self.assertEqual(self.inspect("a")["inspection"]["value"], "3")
        self.assertIn("NameError", self.inspect("b")["error"])
        state = self.session.command({"action": "step"})
        self.assertEqual(state["line"], 2)
        self.assertEqual(state["stack"][0]["function"], "square")
        self.assertEqual(self.inspect("x")["inspection"]["value"], "3")
        state = self.session.command({"action": "continue"})
        self.assertEqual(state["status"], "finished")
        self.assertEqual(state["output"], "9\n")
        self.assertEqual(self.inspect("b")["inspection"]["value"], "9")

    def test_repeated_loop_breakpoints(self):
        self.start("total = 0\nfor i in range(3):\n    total += i\nprint(total)\n")
        for i in range(3):
            state = self.session.command({"action": "continue", "breakpoints": [3]})
            self.assertEqual(state["line"], 3)
            self.assertEqual(self.inspect("i")["inspection"]["value"], str(i))
        self.assertEqual(self.session.command({"action": "continue"})["status"], "finished")

    def test_runtime_error_preserves_failing_function_scope(self):
        self.start("def fail():\n    x = 42\n    return 1 / 0\nfail()\n")
        state = self.session.command({"action": "continue"})
        self.assertEqual(state["status"], "error")
        self.assertIn("ZeroDivisionError", state["error"])
        self.assertEqual(self.inspect("x")["inspection"]["value"], "42")

    def test_syntax_error_and_restart(self):
        self.assertEqual(self.start("if ???")["status"], "error")
        self.start("a = 4")
        self.session.command({"action": "continue"})
        self.assertEqual(self.inspect("a")["inspection"]["value"], "4")
        self.start("b = 5")
        self.session.command({"action": "continue"})
        self.assertIn("NameError", self.inspect("a")["error"])

    def test_continue_yields_on_infinite_python_loop(self):
        self.start("n = 0\nwhile True:\n    n += 1\n")
        state = self.session.command({"action": "continue"})
        self.assertEqual(state["status"], "paused")
        self.assertEqual(state["reason"], "Step limit reached")

    def test_native_hang_is_terminated(self):
        self.session.timeout = .25
        self.start("import time\ntime.sleep(3)")
        with self.assertRaisesRegex(RuntimeError, "exceeded"):
            self.session.command({"action": "continue"})
        self.assertIsNone(self.session.process)

    def test_print_and_native_stdout_cannot_corrupt_protocol(self):
        self.start("import os\nos.write(1, b'not json\\n')\nprint('hello')")
        self.assertEqual(self.session.command({"action": "continue"})["output"], "hello\n")

    def test_tensors_and_expression_in_live_scope(self):
        self.start("import torch\nx = torch.arange(24.).reshape(2,3,4)\ny = x.transpose(1,2)\nx[0,0,0] = 99\n")
        state = self.session.command({"action": "continue"})
        self.assertEqual(state["status"], "finished", state.get("error"))
        x = self.inspect("x")["inspection"]
        self.assertEqual(x["shape"], [2, 3, 4])
        self.assertEqual(x["values"][0][0], 99)
        self.assertEqual(x["layers"][1]["values"][0][0], 12)
        self.assertEqual(self.inspect("x[:, 0]")["inspection"]["shape"], [2, 4])
        y = self.inspect("y", row_axis=2, col_axis=1, fixed=[1, 0, 0])["inspection"]
        self.assertEqual(y["values"], [[12.,13.,14.,15.],[16.,17.,18.,19.],[20.,21.,22.,23.]])


if __name__ == "__main__":
    unittest.main()
