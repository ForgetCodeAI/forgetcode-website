import unittest
import torch
from tensor_lens.motion import capture_motion
from tensor_lens.server import Session


class MotionTests(unittest.TestCase):
    def check_cells(self, motion, before, after):
        self.assertTrue(motion["cells"], motion)
        self.assertEqual(len({c["id"] for c in motion["cells"]}), len(motion["cells"]))
        for cell in motion["cells"]:
            self.assertEqual(cell["value"], before[tuple(cell["source"])].item())
            if cell["target"] is not None:
                self.assertEqual(cell["value"], after[tuple(cell["target"])].item())

    def test_reshape_noncontiguous_real_values(self):
        x = torch.tensor([[9, 7, 5], [3, 1, -2]]).t()
        y = x.reshape(2, 3)
        m = capture_motion("aten.reshape.default", x, y, {"shape": [2, 3]})
        self.check_cells(m, x, y)
        self.assertEqual([c["value"] for c in m["cells"]], [9, 3, 7, 1, 5, -2])
        self.assertEqual(m["cells"][2]["source"], [1, 0])
        self.assertEqual(m["cells"][2]["target"], [0, 2])

    def test_duplicate_values_map_by_coordinate_not_value(self):
        x = torch.ones(2, 3)
        y = x.t()
        m = capture_motion("aten.t.default", x, y, {})
        self.check_cells(m, x, y)
        self.assertEqual(
            [c["target"] for c in m["cells"]],
            [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]],
        )

    def test_strided_negative_bound_slice_and_select(self):
        x = torch.arange(24).reshape(2, 3, 4)
        y = x[:, :, -3::2]
        m = capture_motion(
            "aten.slice.Tensor",
            x,
            y,
            {"dim": -1, "start": -3, "end": None, "step": 2},
            True,
        )
        self.check_cells(m, x, y)
        self.assertEqual(len([c for c in m["cells"] if c["target"] is not None]), 12)
        z = x.select(-2, -1)
        m = capture_motion("aten.select.int", x, z, {"dim": -2, "index": -1}, True)
        self.check_cells(m, x, z)
        self.assertTrue(
            all(c["source"][1] == 2 for c in m["cells"] if c["target"] is not None)
        )

    def test_permute_higher_rank(self):
        x = torch.arange(24).reshape(2, 3, 4)
        y = x.permute(2, 0, 1)
        m = capture_motion("aten.permute.default", x, y, {"dims": [2, 0, 1]}, True)
        self.check_cells(m, x, y)
        self.assertEqual(m["cells"][-1]["target"], [3, 1, 2])

    def test_large_slice_keeps_context_members_that_also_survive(self):
        x = torch.arange(10000).reshape(100, 100)
        y = x[:, 50:]
        m = capture_motion(
            "aten.slice.Tensor",
            x,
            y,
            {"dim": 1, "start": 50, "end": None, "step": 1},
            True,
        )
        self.check_cells(m, x, y)
        self.assertLessEqual(len(m["cells"]), 48)
        self.assertTrue(m["partial_input"])
        self.assertTrue(m["partial_output"])
        for c in m["cells"]:
            self.assertEqual(c["target"] is not None, c["source"][1] >= 50)
        # For transpose, context samples beyond the output window also survive.
        m = capture_motion("aten.transpose.int", x, x.t(), {"dim0": 0, "dim1": 1}, True)
        self.check_cells(m, x, x.t())
        self.assertTrue(all(c["target"] is not None for c in m["cells"]))

    def test_empty_scalar_meta_and_unsupported(self):
        x = torch.arange(4)
        m = capture_motion(
            "aten.slice.Tensor", x, x[2:2], {"dim": 0, "start": 2, "end": 2}
        )
        self.assertTrue(all(c["target"] is None for c in m["cells"]))
        self.assertEqual(m["output_count"], 0)
        x = torch.tensor(7)
        m = capture_motion("aten.view.default", x, x.view(1), {"size": [1]})
        self.assertEqual(
            m["cells"][0], {"id": "cell:", "source": [], "target": [0], "value": 7}
        )
        x = torch.empty(2, 3, device="meta")
        self.assertIn(
            "unavailable", capture_motion("aten.t.default", x, x.t(), {})["notice"]
        )
        self.assertIsNone(capture_motion("aten.sin.default", x, x, {}))

    def test_runtime_capture_freezes_motion_and_does_not_record_its_gathers(self):
        s = Session(timeout=25)
        self.addCleanup(s.stop)
        s.command(
            {
                "action": "start",
                "code": "import torch\nx=torch.tensor([[8.,2.,8.],[4.,5.,6.]])\ny=x.t()\nz=y.reshape(2,3)\nx.add_(100)\n",
            }
        )
        state = s.command({"action": "continue"})
        self.assertEqual(state["status"], "finished", state.get("error"))
        ops = [e for e in state["trace"]["events"] if e["kind"] == "operation"]
        event = next(e for e in ops if e["op"] == "aten.t.default")
        self.assertEqual(
            [c["value"] for c in event["motion"]["cells"]],
            [8.0, 2.0, 8.0, 4.0, 5.0, 6.0],
        )
        self.assertTrue(event["motion"]["shared_storage"])
        self.assertFalse(any(e["op"].startswith("aten.index.") for e in ops))
        self.assertTrue(any(e.get("motion", {}).get("kind") == "reshape" for e in ops))


class TutorialBindingTests(unittest.TestCase):
    def test_saved_tutorial_has_every_scene_and_real_motion_samples(self):
        import json
        from pathlib import Path

        lesson = json.loads(
            (
                Path(__file__).parents[1] / "tensor_lens/static/tutorials.json"
            ).read_text()
        )["tutorials"][0]
        session = Session(timeout=25)
        self.addCleanup(session.stop)
        session.command({"action": "start", "code": lesson["code"]})
        result = session.command({"action": "continue"})
        self.assertEqual(result["status"], "finished", result.get("error"))
        for step in lesson["steps"]:
            events = [
                e
                for e in result["trace"]["events"]
                if e["line"] == step["line"]
                and (
                    e.get("op") == step["op"]
                    if "op" in step
                    else e["kind"] == step["kind"]
                )
            ]
            self.assertGreater(len(events), step["occurrence"], step["id"])
            if step["id"] not in ("import", "sequence", "output"):
                event = events[step["occurrence"]]
                self.assertTrue(event.get("motion", {}).get("cells"), event)
                self.assertFalse(event["motion"]["partial_input"])
                self.assertFalse(event["motion"]["partial_output"])
        slice_event = next(
            e for e in result["trace"]["events"] if e.get("op") == "aten.slice.Tensor"
        )
        self.assertEqual(
            sum(c["target"] is not None for c in slice_event["motion"]["cells"]), 12
        )


if __name__ == "__main__":
    unittest.main()
