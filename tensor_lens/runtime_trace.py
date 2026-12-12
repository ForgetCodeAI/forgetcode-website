"""Bounded, immutable execution evidence from eager PyTorch dispatch.

No source evaluation, tensor wrappers, model calls, or tutorial recipes.
"""

import builtins
from contextlib import contextmanager
import json
import sys
import time
import types
import weakref

from tensor_lens.inspection import clean, describe
from tensor_lens.motion import capture_motion

FILENAME = "<tensor-lens>"


class RuntimeTrace:
    def __init__(self, max_events=240, max_bytes=1500000):
        self.events = []
        self.bytes = 0
        self.max_events = max_events
        self.max_bytes = max_bytes
        self.sequence = 0
        self.dropped = 0
        self.tensors = {}
        self.next_tensor = 0
        self.refs = {}
        self.storage_refs = {}
        self.names = {}
        self.storage_versions = {}
        self.producers = {}
        self.storage_producers = {}
        self.scopes = {}
        self.mode = None
        self.suspended = 0
        self.installing = False
        self.capture_error = None
        self.active = False
        self.output_cursor = 0

    @contextmanager
    def quiet(self):
        self.suspended += 1
        try:
            yield
        finally:
            self.suspended -= 1

    def add(self, event):
        self.sequence += 1
        event["id"] = self.sequence
        raw = json.dumps(event, allow_nan=False)
        size = len(raw.encode())
        if size > self.max_bytes:
            self.dropped += 1
            return event["id"]
        self.events.append(event)
        self.bytes += size
        # Bound both total retained events and JSON transfer size.
        while len(self.events) > self.max_events or self.bytes > self.max_bytes:
            old = self.events.pop(0)
            self.bytes -= len(json.dumps(old, allow_nan=False).encode())
            self.dropped += 1
        if self.sequence % 128 == 0 and self.events:
            minimum = self.events[0]["id"]
            self.producers = {k: v for k, v in self.producers.items() if v >= minimum}
            self.storage_producers = {
                k: v for k, v in self.storage_producers.items() if v >= minimum
            }
            retained = {
                s["tensor_id"]
                for e in self.events
                for s in e.get("inputs", []) + e.get("outputs", [])
            } | set(self.refs)
            self.names = {k: v for k, v in self.names.items() if k in retained}
        return event["id"]

    def tensor_info(self, value):
        key = id(value)
        entry = self.tensors.get(key)
        if entry is not None and entry[0]() is value:
            return entry[1], entry[2]
        self.next_tensor += 1
        tid = f"t{self.next_tensor}"
        try:
            storage = (str(value.device), value.untyped_storage()._cdata)
        except Exception:
            storage = ("object", tid)

        def released(ref):
            existing = self.tensors.get(key)
            if existing and existing[1] == tid:
                self.tensors.pop(key, None)
            self.refs.pop(tid, None)
            owners = self.storage_refs.get(storage, set())
            owners.discard(tid)
            if not owners:
                self.storage_refs.pop(storage, None)
                self.storage_versions.pop(storage, None)
                self.storage_producers = {
                    k: v for k, v in self.storage_producers.items() if k[0] != storage
                }

        ref = weakref.ref(value, released)
        self.tensors[key] = (ref, tid, storage)
        self.refs[tid] = ref
        self.storage_refs.setdefault(storage, set()).add(tid)
        return tid, storage

    def object_for(self, tid):
        ref = self.refs.get(tid)
        return ref() if ref else None

    def snapshot(self, value, path="tensor"):
        tensor_id, storage = self.tensor_info(value)
        version = self.storage_versions.get(storage, 0)
        data = describe(value)
        data.update(tensor_id=tensor_id, revision=version, path=path)
        producer = self.producers.get(
            (tensor_id, version), self.storage_producers.get((storage, version))
        )
        if producer:
            data["producer"] = producer
        try:
            if (
                value.device.type == "meta"
                or value.layout != sys.modules["torch"].strided
            ):
                data["notice"] = "Metadata only: meta or non-strided tensor."
                return data
            # Keep synchronization/copy bounded; slice before CPU transfer.
            shape = list(value.shape)
            x = value.detach()
            if not shape:
                plane = x
                values = [[clean(plane.cpu().item())]]
                fixed = []
            elif len(shape) == 1:
                plane = x[:16]
                if plane.is_quantized:
                    plane = plane.dequantize()
                values = [clean(plane.cpu().tolist())]
                fixed = [0]
            elif any(n == 0 for n in shape):
                values = []
                fixed = [0] * len(shape)
            else:
                index = (0,) * (len(shape) - 2) + (slice(0, 4), slice(0, 4))
                plane = x[index]
                if plane.is_quantized:
                    plane = plane.dequantize()
                values = clean(plane.cpu().tolist())
                fixed = [0] * len(shape)
                if len(shape) >= 3:
                    depth_axis = len(shape) - 3
                    layers = []
                    for z in range(min(3, shape[depth_axis])):
                        layer = x[(0,) * depth_axis + (z, slice(0, 4), slice(0, 4))]
                        if layer.is_quantized:
                            layer = layer.dequantize()
                        layers.append({"index": z, "values": clean(layer.cpu().tolist())})
                    data.update(layers=layers, depth_axis=depth_axis,
                                layer_sample=f"First {len(layers)} of {shape[depth_axis]} layers along axis {depth_axis}; up to 4×4 cells per layer. Other preceding axes fixed at zero.")
            count = sum(len(row) for row in values)
            data.update(
                values=values,
                fixed=fixed,
                partial=count < data.get("numel", 0),
                sample=(
                    "First 4×4 plane; preceding axes fixed at zero."
                    if len(shape) > 1
                    else "First 16 elements."
                ),
            )
        except Exception as exc:
            data["notice"] = f"Values unavailable: {type(exc).__name__}"
        return data

    def encode(self, value, path, snapshots, depth=0):
        torch = sys.modules.get("torch")
        if torch is not None and isinstance(value, torch.Tensor):
            if len(snapshots) >= 12:
                return {"omitted": "Additional tensor"}
            snap = self.snapshot(value, path)
            snapshots.append(snap)
            return {"tensor": snap["tensor_id"], "revision": snap["revision"]}
        if value is None or type(value) in (bool, int, float, str, complex):
            return clean(value[:300] if type(value) is str else value)
        if depth < 3 and type(value) in (tuple, list):
            out = [
                self.encode(v, f"{path}[{i}]", snapshots, depth + 1)
                for i, v in enumerate(value[:12])
            ]
            if len(value) > 12:
                out.append({"omitted": len(value) - 12})
            return out
        if depth < 3 and type(value) is dict:
            return {
                str(k)[:80]: self.encode(v, f"{path}.{k}", snapshots, depth + 1)
                for k, v in list(value.items())[:12]
                if type(k) in (str, int)
            }
        if torch is not None and isinstance(
            value, (torch.dtype, torch.device, torch.layout)
        ):
            return str(value)
        return f"<{type(value).__name__}>"

    def location(self):
        frame = sys._getframe(1)
        while frame:
            if frame.f_code.co_filename == FILENAME:
                return frame
            frame = frame.f_back
        return None

    def dispatch(self, func, args, kwargs):
        if self.suspended:
            return func(*args, **kwargs)
        frame = self.location()
        if frame is None:
            return func(*args, **kwargs)
        from torch.utils._python_dispatch import _disable_current_modes

        inputs, outputs, parameters, writes = [], [], {}, []
        try:
            with self.quiet(), _disable_current_modes():
                schema = func._schema
                for i, value in enumerate(args):
                    arg = schema.arguments[i] if i < len(schema.arguments) else None
                    name = arg.name if arg else f"arg{i}"
                    parameters[name] = self.encode(value, name, inputs)
                    if arg and arg.alias_info and arg.alias_info.is_write:
                        writes.append(value)
                for name, value in kwargs.items():
                    parameters[name] = self.encode(value, name, inputs)
                    arg = next((a for a in schema.arguments if a.name == name), None)
                    if arg and arg.alias_info and arg.alias_info.is_write:
                        writes.append(value)
        except Exception as exc:
            self.capture_error = (
                f"Some arguments could not be captured: {type(exc).__name__}"
            )
        started = time.perf_counter()
        try:
            result = func(*args, **kwargs)
        except BaseException as exc:
            self.add(
                {
                    "kind": "operation",
                    "op": str(func),
                    "line": frame.f_lineno,
                    "function": frame.f_code.co_name,
                    "inputs": inputs,
                    "outputs": [],
                    "parameters": parameters,
                    "error": f"{type(exc).__name__}: {exc}"[:1200],
                }
            )
            raise
        try:
            with self.quiet(), _disable_current_modes():
                storage_writes = set()

                def mutated(v):
                    torch = sys.modules["torch"]
                    if isinstance(v, torch.Tensor):
                        storage_writes.add(self.tensor_info(v)[1])
                    elif type(v) in (list, tuple):
                        for item in v[:12]:
                            mutated(item)

                for value in writes:
                    mutated(value)
                for storage in storage_writes:
                    self.storage_versions[storage] = (
                        self.storage_versions.get(storage, 0) + 1
                    )
                returned = self.encode(result, "result", outputs)
                for value in writes:
                    extra = []
                    self.encode(value, "mutated", extra)
                    for snap in extra:
                        if not any(
                            o["tensor_id"] == snap["tensor_id"] for o in outputs
                        ):
                            outputs.append(snap)
                input_storage = {
                    snap["tensor_id"]: self.tensor_info(obj)[1]
                    for snap in inputs
                    for obj in [self.object_for(snap["tensor_id"])]
                    if obj is not None
                }
                for out in outputs:
                    obj = self.object_for(out["tensor_id"])
                    if obj is not None:
                        storage = self.tensor_info(obj)[1]
                        out["aliases"] = [
                            name
                            for name, key in input_storage.items()
                            if key == storage
                        ]
                event = {
                    "kind": "operation",
                    "op": str(func),
                    "line": frame.f_lineno,
                    "function": frame.f_code.co_name,
                    "inputs": inputs,
                    "outputs": outputs,
                    "parameters": parameters,
                    "returned": returned,
                    "mutates": bool(storage_writes),
                    "duration_ms": round((time.perf_counter() - started) * 1000, 3),
                }
                # A separate bounded sample carries exact source/destination coordinates.
                # Never let an optional animation prevent an otherwise valid trace event.
                try:
                    motion = capture_motion(
                        str(func),
                        args[0] if args else None,
                        result,
                        parameters,
                        any(o.get("aliases") for o in outputs),
                    )
                    if motion is not None:
                        event["motion"] = motion
                except Exception:
                    pass
                event["explanation"] = explain_operation(event)
                event_id = self.add(event)
                for out in outputs:
                    self.producers[(out["tensor_id"], out["revision"])] = event_id
                    obj = self.object_for(out["tensor_id"])
                    if obj is not None:
                        self.storage_producers[
                            (self.tensor_info(obj)[1], out["revision"])
                        ] = event_id
        except Exception as exc:
            self.capture_error = (
                f"Some results could not be captured: {type(exc).__name__}"
            )
        return result

    def install(self):
        if self.mode is not None or self.installing:
            return
        torch = sys.modules.get("torch")
        if torch is None or getattr(
            getattr(torch, "__spec__", None), "_initializing", False
        ):
            return
        self.installing = True
        try:
            from torch.utils._python_dispatch import TorchDispatchMode

            owner = self

            class RecorderMode(TorchDispatchMode):
                def __torch_dispatch__(self, func, types, args=(), kwargs=None):
                    return owner.dispatch(func, args, kwargs or {})

            self.mode = RecorderMode()
            self.mode.__enter__()
            self.active = True
        except Exception as exc:
            self.capture_error = (
                f"PyTorch operation capture unavailable: {type(exc).__name__}: {exc}"
            )
        finally:
            self.installing = False

    @contextmanager
    def enabled(self):
        original = builtins.__import__

        def importing(*args, **kwargs):
            result = original(*args, **kwargs)
            self.install()
            return result

        builtins.__import__ = importing
        try:
            self.install()
            yield
        finally:
            builtins.__import__ = original
            if self.mode:
                self.mode.__exit__(None, None, None)

    def scope(self, frame):
        """Bind names after assignment; freeze changed Python values at line boundaries."""
        current = {}
        torch = sys.modules.get("torch")
        for name, value in list(dict(frame.f_globals, **frame.f_locals).items())[:200]:
            if name.startswith("__"):
                continue
            if torch is not None and isinstance(value, torch.Tensor):
                tid, storage = self.tensor_info(value)
                self.names.setdefault(tid, set()).add(name)
                current[name] = {
                    "tensor_id": tid,
                    "revision": self.storage_versions.get(storage, 0),
                    "shape": list(value.shape),
                    "kind": "torch",
                    "producer": self.producers.get(
                        (tid, self.storage_versions.get(storage, 0))
                    ),
                }
                producer = self.producers.get((tid, current[name]["revision"]))
                for event in reversed(self.events):
                    if event["id"] == producer:
                        for snap in event.get("outputs", []):
                            if snap["tensor_id"] == tid:
                                snap["requires_grad"] = bool(value.requires_grad)
                        break
            elif value is None or type(value) in (bool, int, float, str, complex):
                current[name] = {
                    "kind": "python",
                    "type": type(value).__name__,
                    "value": clean(value[:300] if type(value) is str else value),
                }
            elif isinstance(value, types.ModuleType):
                current[name] = {"kind": "module", "value": value.__name__}
            elif type(value) in (list, tuple, dict):
                current[name] = {
                    "kind": "python",
                    "type": type(value).__name__,
                    "value": self.small_value(value),
                }
        prior = self.scopes.get(id(frame), {})
        changes = [
            {"name": name, "before": prior.get(name), "after": value}
            for name, value in current.items()
            if prior.get(name) != value
        ]
        changes += [
            {"name": name, "before": value, "after": None}
            for name, value in prior.items()
            if name not in current
        ]
        self.scopes[id(frame)] = current
        return changes[:30]

    def line(self, frame, line):
        with self.quiet():
            changes = self.scope(frame)
        self.add(
            {
                "kind": "line",
                "line": line,
                "function": frame.f_code.co_name,
                "changes": changes,
            }
        )

    def small_value(self, value, depth=0):
        if value is None or type(value) in (bool, int, float, str, complex):
            return clean(value[:300] if type(value) is str else value)
        if depth < 2 and type(value) in (list, tuple):
            return [self.small_value(v, depth + 1) for v in value[:12]] + (
                ["…"] if len(value) > 12 else []
            )
        if depth < 2 and type(value) is dict:
            return {
                str(k)[:60]: self.small_value(v, depth + 1)
                for k, v in list(value.items())[:12]
                if type(k) in (str, int)
            }
        return f"<{type(value).__name__}>"

    def flush_output(self, events):
        grouped = []
        for event in events:
            if event["id"] <= self.output_cursor:
                continue
            self.output_cursor = event["id"]
            if grouped and grouped[-1]["line"] == event["line"]:
                grouped[-1]["text"] += event["text"]
            else:
                grouped.append(
                    {"kind": "output", "line": event["line"], "text": event["text"]}
                )
        for event in grouped:
            self.add(event)

    def payload(self):
        # Names are binding metadata; all sampled values remain frozen at execution time.
        retained = {
            s["tensor_id"]
            for e in self.events
            for s in e.get("inputs", []) + e.get("outputs", [])
        }
        return {
            "events": self.events,
            "names": {k: sorted(v)[:8] for k, v in self.names.items() if k in retained},
            "total": self.sequence,
            "dropped": self.dropped,
            "torch_active": self.active,
            "warning": self.capture_error,
            "limits": {
                "events": self.max_events,
                "sample_values": 16,
                "bytes": self.max_bytes,
            },
        }


def explain_operation(event):
    """Deterministic descriptions backed only by observed arguments and shapes."""
    name = event["op"].split(".")[1] if "." in event["op"] else event["op"]
    inputs = event["inputs"]
    outputs = event["outputs"]
    shape = lambda x: (
        "(" + ", ".join(map(str, x.get("shape", []))) + ")"
        if x.get("shape")
        else "scalar"
    )
    ins = ", ".join(shape(x) for x in inputs[:4]) or "no tensor inputs"
    outs = ", ".join(shape(x) for x in outputs[:4]) or "a non-tensor result"
    text = f"{name}: {ins} → {outs}."

    def contains_tensor(value):
        if isinstance(value, dict):
            return "tensor" in value or any(contains_tensor(v) for v in value.values())
        if isinstance(value, list):
            return any(contains_tensor(v) for v in value)
        return False

    arguments = [
        f"{k}={json.dumps(v,ensure_ascii=False)}"
        for k, v in event.get("parameters", {}).items()
        if not contains_tensor(v)
    ]
    if arguments:
        text += " Arguments: " + ", ".join(arguments[:6])[:350] + "."
    if event.get("mutates"):
        text += (
            " Writes into an existing tensor; before and after samples are recorded."
        )
    elif any(o.get("aliases") for o in outputs):
        text += " Output shares storage with an input."
    if (
        len(inputs) >= 2
        and inputs[0].get("shape") != inputs[1].get("shape")
        and name in {"add", "sub", "mul", "div", "pow", "eq", "gt", "lt", "where"}
    ):
        text += " Different input shapes were broadcast for this operation."
    if name in {
        "sum",
        "mean",
        "amax",
        "amin",
        "prod",
        "max",
        "min",
        "argmax",
        "argmin",
    }:
        text += " Aggregates tensor values; the arguments show any explicit dimensions and keepdim setting."
    return text
