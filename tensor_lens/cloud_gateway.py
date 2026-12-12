"""Private Unix-socket bridge inside a single disposable Vercel Sandbox."""
import base64
import json
import socket
import socketserver
import sys
import time
from pathlib import Path
from tensor_lens.server import Session
from tensor_lens.lesson import Lesson
from tensor_lens.formatting import format_python

SOCKET = '/tmp/forget-code.sock'

class Handler(socketserver.StreamRequestHandler):
    def handle(self):
        try:
            payload = json.loads(self.rfile.readline(500001))
            route = payload.pop('_route', 'command')
            if route == 'lesson':
                result = {'notes': Lesson(payload.get('code', '')).public()}
            elif route == 'format':
                result = format_python(payload.get('code'), payload.get('breakpoints'))
            else:
                result = self.server.session.command(payload)
        except Exception as exc:
            result = {'error': str(exc)}
        self.wfile.write(json.dumps(result, allow_nan=False).encode() + b'\n')

def main():
    if len(sys.argv)>1:
        # The request is passed as an argv value, never interpolated into a shell.
        request=base64.b64decode(sys.argv[1])
        deadline=time.monotonic()+15
        with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as client:
            client.settimeout(35)
            while True:
                try:client.connect(SOCKET);break
                except (FileNotFoundError,ConnectionRefusedError):
                    if time.monotonic()>deadline:raise
                    time.sleep(.1)
            client.sendall(request+b'\n')
            print(client.makefile('rb').readline(4_000_000).decode(),end='')
        return
    Path(SOCKET).unlink(missing_ok=True)
    with socketserver.ThreadingUnixStreamServer(SOCKET,Handler) as server:
        server.daemon_threads=True
        server.session=Session(timeout=20)
        try:server.serve_forever()
        finally:server.session.stop()

if __name__=='__main__':main()
