import json
import threading
import time
import unittest
from tensor_lens.server import Session


class RuntimeTraceTests(unittest.TestCase):
    def setUp(self):
        self.session = Session(timeout=25)
        self.addCleanup(self.session.stop)

    def run_code(self, code):
        state = self.session.command({"action": "start", "code": code})
        if state["status"] == "paused":
            state = self.session.command({"action": "continue"})
        return state

    def ops(self, state):
        return [e for e in state["trace"]["events"] if e["kind"] == "operation"]

    def inspect(self, expr):
        return self.session.command({"action": "inspect", "expression": expr})[
            "inspection"
        ]

    def test_edited_source_replaces_recorded_and_live_matrix_and_layers(self):
        before = self.run_code("import torch\nvolume=torch.arange(8).reshape(2,2,2)\n")
        old = self.ops(before)[-1]["outputs"][0]
        self.assertEqual(old["shape"], [2, 2, 2])
        self.session.command({"action": "stop"})
        after = self.run_code("import torch\nvolume=torch.arange(100,112).reshape(3,2,2)\n")
        self.assertEqual(after["status"], "finished", after.get("error"))
        recorded = self.ops(after)[-1]["outputs"][0]
        live = self.inspect("volume")
        for tensor in (recorded, live):
            self.assertEqual(tensor["shape"], [3, 2, 2])
            self.assertEqual(tensor["values"], [[100, 101], [102, 103]])
            self.assertEqual(len(tensor["layers"]), 3)
            self.assertEqual(tensor["layers"][2]["values"], [[108, 109], [110, 111]])
        self.assertEqual(old["values"], [[0, 1], [2, 3]])

    def test_real_intermediate_values_provenance_and_mutation(self):
        s = self.run_code(
            "import torch\nx=torch.arange(6.).reshape(2,3)\ny=x+2\nx.add_(10)\nz=y.sum(1)\nprint(z)\n"
        )
        self.assertEqual(s["status"], "finished", s.get("error"))
        self.assertIsNone(s["trace"]["warning"])
        ops = self.ops(s)
        view = next(e for e in ops if e["op"] == "aten.view.default")
        add = next(e for e in ops if e["op"] == "aten.add.Tensor")
        mutation = next(e for e in ops if e["op"] == "aten.add_.Tensor")
        self.assertEqual(
            view["outputs"][0]["values"], [[0.0, 1.0, 2.0], [3.0, 4.0, 5.0]]
        )
        self.assertEqual(add["inputs"][0]["producer"], view["id"])
        self.assertEqual(
            add["outputs"][0]["values"], [[2.0, 3.0, 4.0], [5.0, 6.0, 7.0]]
        )
        self.assertTrue(mutation["mutates"])
        self.assertEqual(mutation["inputs"][0]["revision"], 0)
        self.assertEqual(mutation["outputs"][0]["revision"], 1)
        self.assertEqual(
            mutation["outputs"][0]["values"], [[10.0, 11.0, 12.0], [13.0, 14.0, 15.0]]
        )
        self.assertEqual(self.inspect("z")["values"], [[9.0, 18.0]])
        self.assertTrue(
            any(
                e["kind"] == "output" and "18." in e["text"]
                for e in s["trace"]["events"]
            )
        )
        self.assertEqual(view["outputs"][0]["values"][0][0], 0.0)
        json.dumps(s, allow_nan=False)

    def test_unlisted_operations_tuple_results_and_slices(self):
        s = self.run_code(
            "import torch\nx=torch.arange(12.).reshape(3,4)\ny=torch.sin(x)\nvalues,indices=torch.topk(y,2,dim=1)\nz=x[1:,::2]\n"
        )
        ops = self.ops(s)
        top = next(e for e in ops if "topk" in e["op"])
        self.assertEqual(len(top["outputs"]), 2)
        self.assertEqual(top["outputs"][0]["shape"], [3, 2])
        self.assertIn("values", s["trace"]["names"][top["outputs"][0]["tensor_id"]])
        self.assertEqual(self.inspect("z")["values"], [[4.0, 6.0], [8.0, 10.0]])
        slices = [e for e in ops if e["op"].startswith("aten.slice.")]
        self.assertTrue(slices)
        self.assertEqual(slices[-1]["parameters"]["step"], 2)
        self.assertTrue(slices[-1]["outputs"][0]["aliases"])

    def test_conv_relu_pool_and_backward(self):
        s = self.run_code(
            "import torch\nimport torch.nn.functional as F\nx=torch.arange(9.).reshape(1,1,3,3).requires_grad_()\nw=torch.ones(1,1,2,2)\ny=F.conv2d(x,w)\nz=F.max_pool2d(F.relu(y),2)\nz.sum().backward()\ngrad=x.grad\n"
        )
        self.assertEqual(s["status"], "finished", s.get("error"))
        ops = self.ops(s)
        self.assertTrue(any("convolution" in e["op"] for e in ops))
        self.assertTrue(any("backward" in e["op"] for e in ops))
        self.assertEqual(self.inspect("z")["values"], [[24.0]])
        self.assertEqual(
            self.inspect("grad")["values"],
            [[0.0, 0.0, 0.0], [0.0, 1.0, 1.0], [0.0, 1.0, 1.0]],
        )

    def test_alias_mutation_revisions_and_frozen_values(self):
        s = self.run_code(
            "import torch\nx=torch.arange(4.)\nv=x.view(2,2)\nv[0].add_(10)\ny=x+0\n"
        )
        ops = self.ops(s)
        add = next(e for e in ops if e["op"] == "aten.add.Tensor")
        self.assertEqual(add["inputs"][0]["revision"], 1)
        self.assertEqual(add["inputs"][0]["values"], [[10.0, 11.0, 2.0, 3.0]])
        self.assertEqual(ops[0]["outputs"][0]["values"], [[0.0, 1.0, 2.0, 3.0]])

    def test_shape_error_retains_inputs_and_python_error(self):
        s = self.run_code("import torch\nx=torch.ones(2,3)\ny=x@x\n")
        self.assertEqual(s["status"], "error")
        failed = [e for e in self.ops(s) if e.get("error")]
        self.assertTrue(failed)
        self.assertEqual(failed[-1]["inputs"][0]["shape"], [2, 3])
        self.assertEqual(failed[-1]["outputs"], [])

    def test_plain_python_changes_and_repeated_function_calls(self):
        s = self.run_code(
            "def square(x):\n    result=x*x\n    return result\nvalues=[]\nfor i in range(3):\n    values.append(square(i))\nprint(values)\n"
        )
        self.assertFalse(s["trace"]["torch_active"])
        changes = [
            c
            for e in s["trace"]["events"]
            for c in e.get("changes", [])
            if c["name"] == "result"
        ]
        self.assertEqual([c["after"]["value"] for c in changes], [0, 1, 4])
        self.assertEqual(s["output"], "[0, 1, 4]\n")

    def test_samples_and_history_are_bounded_and_json_safe(self):
        s = self.run_code(
            'import torch\nx=torch.arange(10000.).reshape(100,100)\nfor i in range(150):\n    x=x+1\nedge=torch.tensor([float("nan"),float("inf")])\n'
        )
        t = s["trace"]
        self.assertGreater(t["dropped"], 0)
        self.assertLessEqual(len(t["events"]), 240)
        for e in self.ops(s):
            for snap in e["inputs"] + e["outputs"]:
                self.assertLessEqual(sum(map(len, snap.get("values", []))), 16)
        self.assertLess(len(json.dumps(t)), 1600000)
        json.dumps(s, allow_nan=False)

    def test_inspection_does_not_pollute_recorded_operations(self):
        self.session.command(
            {"action": "start", "code": "import torch\nx=torch.arange(4.)\ny=x+1\n"}
        )
        before = self.session.command({"action": "continue", "breakpoints": [3]})
        self.inspect("x.sin()")
        after = self.session.command({"action": "continue"})
        self.assertFalse(any("sin" in e["op"] for e in self.ops(after)))
        self.assertEqual(
            before["trace"]["events"],
            after["trace"]["events"][: len(before["trace"]["events"])],
        )

    def test_stop_interrupts_a_running_native_call(self):
        self.session.command(
            {"action": "start", "code": "import time\ntime.sleep(10)\n"}
        )
        errors = []

        def run():
            try:
                self.session.command({"action": "continue"})
            except Exception as exc:
                errors.append(str(exc))

        thread = threading.Thread(target=run)
        thread.start()
        time.sleep(0.1)
        started = time.monotonic()
        self.session.command({"action": "stop"})
        thread.join(2)
        self.assertFalse(thread.is_alive())
        self.assertLess(time.monotonic() - started, 2)
        self.assertIsNone(self.session.process)


if __name__ == "__main__":
    unittest.main()
