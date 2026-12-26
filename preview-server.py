#!/usr/bin/env python3
"""Preview the website on your own computer.

Run this file (double-click it, or type: python preview-server.py), then open http://localhost:8765
The 3D view needs this: browsers block it when index.html is opened directly as a file.
You don't need to upload this file to the web host.
"""
import functools
import http.server
import os
import webbrowser

PORT = 8765
FOLDER = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    # Windows sometimes reports the wrong type for these, and browsers then refuse the scripts.
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".css": "text/css",
        ".webp": "image/webp",
        ".webmanifest": "application/manifest+json",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    handler = functools.partial(Handler, directory=FOLDER)
    with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler) as server:
        address = f"http://localhost:{PORT}"
        print(f"SL Groups Marine Pvt. Ltd. website: {address}   (press Ctrl+C to stop)")
        webbrowser.open(address)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
