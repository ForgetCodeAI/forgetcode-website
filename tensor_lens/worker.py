"""One disposable CPython debugger process. Protocol travels on a private socket."""
import io
import json
import os
import socket
import sys
import traceback
from types import SimpleNamespace

from tensor_lens.inspection import inspect_value, variables
from tensor_lens.lesson import Lesson
from tensor_lens.runtime_trace import RuntimeTrace

FILENAME = "<tensor-lens>"


class Output(io.TextIOBase):
    def __init__(self):
        self.text = ""
        self.events = []
        self.sequence = 0

    def write(self, text):
        text = str(text)
        self.text = (self.text + text)[-24000:]
        frame = sys._getframe(1)
        while frame and frame.f_code.co_filename != FILENAME:
            frame = frame.f_back
        if frame:
            self.sequence += 1
            self.events.append({'id':self.sequence,'line': frame.f_lineno, 'text': text[-24000:]})
            size = sum(len(event['text']) for event in self.events)
            while len(self.events) > 512 or size > 24000:
                size -= len(self.events.pop(0)['text'])
        return len(text)

    def flush(self):
        pass


class Debugger:
    def __init__(self, channel):
        self.channel = channel
        self.output = Output()
        self.mode = "step"
        self.breakpoints = set()
        self.remaining = 10000
        self.steps = 0
        self.last_line = None
        self.step_depth = 0
        self.previous_values = {}
        self.frame_lines = {}
        self.lesson = None
        self.target_line = None
        self.target_frame = None
        self.target_failed = False
        self.runtime = RuntimeTrace()

    @staticmethod
    def depth(frame):
        depth = 0
        while frame:
            depth += frame.f_code.co_filename == FILENAME
            frame = frame.f_back
        return depth

    def context(self, frame, values):
        previous = self.previous_values.get(id(frame), {})
        tokens = {}
        scope = dict(frame.f_globals, **frame.f_locals)
        for item in values:
            name = item['name']
            value = scope.get(name)
            version = None
            if item['kind'] == 'torch':
                try:
                    version = value._version
                except Exception:
                    pass
            tokens[name] = (id(value), version, str(item))
        changed = [name for name in tokens if tokens[name] != previous.get(name)]
        self.previous_values[id(frame)] = tokens
        prior_line = self.frame_lines.get(id(frame)) if hasattr(frame, 'f_code') else self.last_line
        last = self.lesson.at(prior_line) if self.lesson else None
        current = self.lesson.at(frame.f_lineno) if self.lesson else None
        candidates = (last['targets'] if last else []) + changed[::-1] + (current['references'] if current else [])
        focus = next((name for name in candidates if name in tokens), None)
        return changed, focus

    def send(self, payload):
        self.channel.write((json.dumps(payload, allow_nan=False) + "\n").encode())
        self.channel.flush()

    def receive(self):
        line = self.channel.readline()
        if not line:
            raise SystemExit(0)
        return json.loads(line)

    def pause(self, frame, status="paused", error=None, reason=None, after_return=False):
        with self.runtime.quiet():
            return self._pause(frame,status,error,reason,after_return)

    def _pause(self, frame, status="paused", error=None, reason=None, after_return=False):
        stack = []
        current = frame
        while current and hasattr(current, "f_code"):
            if current.f_code.co_filename == FILENAME:
                stack.append({"function": current.f_code.co_name, "line": current.f_lineno})
            current = current.f_back
        values = variables(frame.f_globals, frame.f_locals)
        changed, focus = self.context(frame, values)
        self.send({"status": status, "line": frame.f_lineno if status == "paused" and not after_return else None,
                   "last_line": self.last_line, "step": self.steps,
                   "variables": values, "changed": changed, "focus": focus,
                   "explanation": self.lesson.at(frame.f_lineno) if self.lesson and status == 'paused' and not after_return else None,
                   "stack": stack, "output": self.output.text, "output_events": self.output.events,
                   "trace": self.runtime.payload(), "error": error, "reason": reason})
        while True:
            command = self.receive()
            action = command.get("action")
            if action == "inspect":
                try:
                    expression = command.get("expression", "").strip()
                    if not expression or len(expression) > 4000:
                        raise ValueError("Enter a Python expression (up to 4,000 characters).")
                    value = eval(compile(expression, "<inspection>", "eval"), frame.f_globals, frame.f_locals)
                    result = inspect_value(value, command.get("options"))
                    self.send({"inspection": result, "expression": expression})
                except BaseException as exc:
                    self.send({"error": f"{type(exc).__name__}: {exc}"})
            elif action in ("step", "next", "continue", "run_to") and status == "paused":
                if action == 'run_to':
                    target = command.get('target_line')
                    if type(target) is not int or target not in self.lesson.notes:
                        self.send({'error': 'Choose an executable statement.'})
                        continue
                    self.target_line = target
                    self.target_frame = frame if not after_return and self.lesson.at(frame.f_lineno)['id'] == target else None
                    self.target_failed = False
                else:
                    self.target_line = self.target_frame = None
                self.mode = action
                self.step_depth = self.depth(frame)
                self.breakpoints = set(command.get("breakpoints", []))
                self.remaining = 10000
                return
            elif action == "stop":
                raise SystemExit(0)
            else:
                self.send({"error": "Execution has ended. Restart to step again."})

    def trace(self, frame, event, arg):
        if self.runtime.suspended:
            return self.trace
        if frame.f_code.co_filename != FILENAME:
            return None
        if event == 'call':
            self.frame_lines.pop(id(frame), None)
            self.runtime.scopes.pop(id(frame), None)
        if event in ('line','return'):
            try:
                self.runtime.flush_output(self.output.events)
                previous=self.frame_lines.get(id(frame))
                if previous is not None:self.runtime.line(frame,previous)
                elif event=='line':
                    with self.runtime.quiet():self.runtime.scope(frame)
            except Exception as exc:
                self.runtime.capture_error = f'Some Python state could not be captured: {type(exc).__name__}'
        if event == 'exception' and frame is self.target_frame:
            self.target_failed = True
        if event == 'return' and self.mode == 'run_to' and frame is self.target_frame and not self.target_failed:
            self.pause(frame, reason='target complete', after_return=True)
        if event == "line":
            self.steps += 1
            self.remaining -= 1
            target_complete = False
            if self.mode == 'run_to':
                current_note = self.lesson.at(frame.f_lineno)
                if frame is self.target_frame and (not current_note or current_note['id'] != self.target_line):
                    target_complete = True
                elif self.target_frame is None and current_note and current_note['id'] == self.target_line:
                    self.target_frame = frame
                    self.target_failed = False
            if self.mode == "step" or (self.mode == "next" and self.depth(frame) <= self.step_depth) or target_complete or frame.f_lineno in self.breakpoints or self.remaining <= 0:
                reason = "Step limit reached" if self.remaining <= 0 else ("target failed" if self.target_failed else "target complete") if target_complete else "breakpoint" if frame.f_lineno in self.breakpoints else None
                self.pause(frame, reason=reason)
            self.last_line = frame.f_lineno
            self.frame_lines[id(frame)] = frame.f_lineno
        if event == 'return':
            self.runtime.scopes.pop(id(frame), None)
            self.frame_lines.pop(id(frame), None)
            self.previous_values.pop(id(frame), None)
        return self.trace

    def run(self, source):
        scope = {"__name__": "__main__", "__file__": FILENAME}
        final_frame = SimpleNamespace(f_globals=scope, f_locals=scope, f_lineno=0)
        sys.stdout = sys.stderr = self.output
        sys.stdin = io.StringIO("")
        error = None
        try:
            code = compile(source, FILENAME, "exec")
            self.lesson = Lesson(source)
            sys.settrace(self.trace)
            with self.runtime.enabled():
                exec(code, scope, scope)
        except BaseException as exc:
            sys.settrace(None)
            error = "".join(traceback.format_exception(type(exc), exc, exc.__traceback__))[-12000:]
            tb = exc.__traceback__
            while tb:
                if tb.tb_frame.f_code.co_filename == FILENAME:
                    final_frame = tb.tb_frame
                    self.last_line = tb.tb_lineno
                tb = tb.tb_next
        finally:
            sys.settrace(None)
        self.pause(final_frame, status="error" if error else "finished", error=error)


if __name__ == "__main__":
    connection = socket.socket(fileno=int(os.environ["TENSOR_LENS_FD"]))
    with connection, connection.makefile("rwb") as channel:
        debugger = Debugger(channel)
        debugger.run(debugger.receive()["code"])
