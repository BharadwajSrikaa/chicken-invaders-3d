import http.server
import os
import socketserver
import sys
import webbrowser
from functools import partial

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8473
DIST_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dist")

class WasmHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".wasm": "application/wasm",
        ".js": "application/javascript",
        ".html": "text/html; charset=utf-8",
    }
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

if __name__ == "__main__":
    handler = partial(WasmHandler, directory=DIST_DIR)
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", PORT), handler) as httpd:
        url = f"http://127.0.0.1:{PORT}/"
        print(f"Serving Galactic Cluck 3D at {url} (Ctrl+C to stop)")
        if "--no-open" not in sys.argv:
            webbrowser.open(url)
        httpd.serve_forever()
