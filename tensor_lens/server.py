"""Loopback-only web server and lifecycle management for the Python worker."""
import argparse
import json
import os
import re
from pathlib import Path
import secrets
import signal
import socket
import subprocess
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from tensor_lens.lesson import Lesson
from tensor_lens.formatting import format_python
from tensor_lens.speech import SpeechService

ROOT = Path(__file__).resolve().parent


class SessionPool:
    """Isolate embedded players, including players in the same article."""
    def __init__(self, timeout=20, limit=24):
        self.timeout, self.limit = timeout, limit
        self.sessions = {}
        self.lock = threading.Lock()

    def create(self):
        with self.lock:
            if len(self.sessions) >= self.limit:
                raise RuntimeError("Too many open players. Close an unused player and reload.")
            key = secrets.token_urlsafe(24)
            self.sessions[key] = Session(timeout=self.timeout)
            return key

    def get(self, key):
        with self.lock:
            if key not in self.sessions:
                raise ValueError("This player session has closed. Reload the player.")
            return self.sessions[key]

    def close(self, key):
        with self.lock:
            session = self.sessions.pop(key, None)
        if session:
            session.stop()

    def close_all(self):
        for key in list(self.sessions):
            self.close(key)


class Session:
    def __init__(self, timeout=20):
        self.process = None
        self.connection = None
        self.channel = None
        self.lock = threading.Lock()
        self.timeout = timeout

    def stop(self):
        process, self.process = self.process, None
        if process is not None:
            try:
                os.killpg(process.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            process.wait()
        if self.channel:
            self.channel.close()
            self.channel = None
        if self.connection:
            self.connection.close()
            self.connection = None

    def exchange(self, command):
        if not self.process or not self.channel:
            raise ValueError("Start a session first.")
        try:
            self.channel.write((json.dumps(command) + "\n").encode())
            self.channel.flush()
            response = self.channel.readline(4_000_000)
            if not response:
                raise RuntimeError("Python worker exited. Restart the session.")
            return json.loads(response)
        except (TimeoutError, OSError) as exc:
            self.stop()
            raise RuntimeError(f"Execution exceeded {self.timeout}s or the worker disconnected. Session stopped; restart to continue.") from exc

    def command(self, payload):
        if payload.get('action') == 'stop':
            self.stop()
            return {'status':'stopped','variables':[],'output':''}
        with self.lock:
            action = payload.get("action")
            if action == "start":
                source = payload.get("code")
                if not isinstance(source, str) or len(source) > 100000:
                    raise ValueError("Code must be text and at most 100,000 characters.")
                self.stop()
                parent, child = socket.socketpair()
                parent.settimeout(self.timeout)
                env = dict(os.environ, TENSOR_LENS_FD=str(child.fileno()), PYTHONUNBUFFERED="1")
                env["PYTHONPATH"] = str(ROOT.parent) + os.pathsep + env.get("PYTHONPATH", "")
                try:
                    self.process = subprocess.Popen([sys.executable, "-m", "tensor_lens.worker"],
                                                    env=env, pass_fds=(child.fileno(),),
                                                    stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                                                    stderr=subprocess.DEVNULL, start_new_session=True)
                finally:
                    child.close()
                self.connection = parent
                self.channel = parent.makefile("rwb")
                return self.exchange({"code": source})
            if action == "stop":
                self.stop()
                return {"status": "stopped", "variables": [], "output": ""}
            if action not in ("step", "next", "continue", "run_to", "inspect"):
                raise ValueError("Unknown action.")
            return self.exchange(payload)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def respond(self, status, data, content_type="application/json", headers=None, head=False):
        body = json.dumps(data).encode() if content_type == "application/json" else data
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; connect-src 'self'; media-src 'self' blob:; frame-src 'self'; frame-ancestors 'self'")
        for key, value in (headers or {}).items():
            self.send_header(key, str(value))
        self.end_headers()
        if head:
            return
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            # Pausing narration intentionally aborts an in-flight audio response.
            pass

    def valid_host(self):
        return self.headers.get("Host") in {f"127.0.0.1:{self.server.server_port}", f"localhost:{self.server.server_port}"}

    def serve_tutorial_media(self, path, head=False):
        # Strict, versioned static assets only. Never resolve arbitrary local paths.
        if not re.fullmatch(r"/tutorial-media/[a-z0-9_-]+/[a-z0-9_-]+\.(mp4|jpg|vtt|json)", path):
            return self.respond(404, {"error": "Not found"}, head=head)
        file = ROOT / "static" / path.lstrip("/")
        if not file.is_file():
            return self.respond(404, {"error": "Not found"}, head=head)
        data = file.read_bytes()
        size = len(data)
        headers = {"Accept-Ranges": "bytes"}
        status = 200
        requested = self.headers.get("Range")
        if requested:
            match = re.fullmatch(r"bytes=(\d*)-(\d*)", requested)
            if not match or not any(match.groups()):
                return self.respond(416, b"", "video/mp4", {"Content-Range": f"bytes */{size}"}, head=head)
            first, last = match.groups()
            start = int(first) if first else max(0, size-int(last))
            end = min(size-1, int(last)) if first and last else size-1
            if start >= size or end < start:
                return self.respond(416, b"", "video/mp4", {"Content-Range": f"bytes */{size}"}, head=head)
            headers["Content-Range"] = f"bytes {start}-{end}/{size}"
            data = data[start:end+1]
            status = 206
        content_type = {".mp4": "video/mp4", ".jpg": "image/jpeg", ".vtt": "text/vtt; charset=utf-8", ".json": "application/json; charset=utf-8"}[file.suffix]
        return self.respond(status, data, content_type, headers, head)

    def do_HEAD(self):
        if not self.valid_host():
            return self.respond(403, {"error": "Invalid host."}, head=True)
        return self.serve_tutorial_media(self.path.split("?")[0], head=True)

    def do_GET(self):
        if not self.valid_host():
            return self.respond(403, {"error": "Invalid host."})
        path = self.path.split("?")[0]
        if path.startswith("/tutorial-media/"):
            return self.serve_tutorial_media(path)
        if re.fullmatch(r"/manim-web/[A-Za-z0-9_-]+\.js(?:\.LEGAL\.txt)?", path):
            file = ROOT / "static" / path.lstrip("/")
            if file.is_file():
                return self.respond(200, file.read_bytes(), "text/plain" if path.endswith(".txt") else "text/javascript; charset=utf-8")
            return self.respond(404, {"error": "Not found"})
        if path == "/api/config":
            try:
                return self.respond(200, {"token": self.server.token, "session_id": self.server.sessions.create(), "python": sys.version.split()[0], "speech": self.server.speech.available()})
            except RuntimeError as exc:
                return self.respond(429, {"error": str(exc)})
        files = {"/manim-player.js": ("manim-player.js", "text/javascript; charset=utf-8"),
                 "/brand.svg": ("brand.svg", "image/svg+xml"),
                 "/ui-icons.js": ("ui-icons.js", "text/javascript; charset=utf-8"),
                 "/navigation.js": ("navigation.js", "text/javascript; charset=utf-8"),
                 "/tutorials.json": ("tutorials.json", "application/json; charset=utf-8"),
                 "/tutorial-script.js": ("tutorial-script.js", "text/javascript; charset=utf-8"),
                 "/tutorial-playback.js": ("tutorial-playback.js", "text/javascript; charset=utf-8"),
                 "/tutorial-voice.js": ("tutorial-voice.js", "text/javascript; charset=utf-8"),
                 "/motion.js": ("motion.js", "text/javascript; charset=utf-8"),
                 "/runtime-app.js": ("runtime-app.js", "text/javascript; charset=utf-8"),
                 "/runtime.css": ("runtime.css", "text/css; charset=utf-8"),
                 "/": ("reader.html", "text/html; charset=utf-8"),
                 "/reader.js": ("reader.js", "text/javascript; charset=utf-8"),
                 "/article-video.js": ("article-video.js", "text/javascript; charset=utf-8"),
                 "/reader.css": ("reader.css", "text/css; charset=utf-8"),
                 "/library.js": ("library.js", "text/javascript; charset=utf-8"),
                 "/library.json": ("library.json", "application/json; charset=utf-8"),
                 "/tensor-player.js": ("tensor-player.js", "text/javascript; charset=utf-8"),
                 "/teaching-scenes.js": ("teaching-scenes.js", "text/javascript; charset=utf-8"),
                 "/player": ("index.html", "text/html; charset=utf-8"),
                 "/playground": ("index.html", "text/html; charset=utf-8"),
                 "/embed-demo": ("embed-demo.html", "text/html; charset=utf-8"),
                 "/app.js": ("app.js", "text/javascript; charset=utf-8"),
                 "/playback.js": ("playback.js", "text/javascript; charset=utf-8"),
                 "/explainer.js": ("explainer.js", "text/javascript; charset=utf-8"),
                 "/style.css": ("style.css", "text/css; charset=utf-8")}
        if path not in files:
            return self.respond(404, {"error": "Not found"})
        name, content_type = files[path]
        self.respond(200, (ROOT / "static" / name).read_bytes(), content_type)

    def do_POST(self):
        expected_origins = {f"http://127.0.0.1:{self.server.server_port}", f"http://localhost:{self.server.server_port}"}
        if (not self.valid_host() or self.headers.get("Origin") not in expected_origins | {None}
                or not secrets.compare_digest(self.headers.get("X-Tensor-Lens-Token", ""), self.server.token)):
            return self.respond(403, {"error": "Only the local Forget Code page can control this session."})
        if self.path not in ("/api/command", "/api/lesson", "/api/speech", "/api/format", "/api/session/close"):
            return self.respond(404, {"error": "Not found"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 500000:
                raise ValueError("Invalid request size.")
            payload = json.loads(self.rfile.read(length))
            if not isinstance(payload, dict):
                raise ValueError("Expected a JSON object.")
            if self.path == "/api/format":
                return self.respond(200, format_python(payload.get("code"), payload.get("breakpoints")))
            if self.path == "/api/lesson":
                source = payload.get('code', '')
                if not isinstance(source, str) or len(source) > 100000:
                    raise ValueError('Source must be text and at most 100,000 characters.')
                return self.respond(200, {"notes": Lesson(source).public()})
            if self.path == "/api/speech":
                return self.respond(200, self.server.speech.generate(payload), 'audio/wav')
            key = self.headers.get("X-Tensor-Lens-Session")
            if self.path == "/api/session/close":
                self.server.sessions.close(key)
                return self.respond(200, {"closed": True})
            session = self.server.sessions.get(key) if key else self.server.session
            self.respond(200, session.command(payload))
        except Exception as exc:
            self.respond(400, {"error": str(exc)})


def main():
    parser = argparse.ArgumentParser(description="Forget Code — local Python and tensor debugger")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--timeout", type=float, default=20, help="Maximum seconds for a step or inspection")
    args = parser.parse_args()
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    server.token = secrets.token_urlsafe(32)
    server.session = Session(timeout=args.timeout)
    server.sessions = SessionPool(timeout=args.timeout)
    server.speech = SpeechService()
    print(f"Forget Code → http://127.0.0.1:{server.server_port}", flush=True)
    print("Runs Python with your local permissions. Use code you trust. Ctrl+C to quit.", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.session.stop()
        server.sessions.close_all()
        server.speech.close()
        server.server_close()


if __name__ == "__main__":
    main()
