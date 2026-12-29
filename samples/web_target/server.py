"""INTENTIONALLY MISCONFIGURED local page for the website review demo. Listens on 127.0.0.1 only."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        robots = self.path == "/robots.txt"
        body = b"User-agent: *\nDisallow: /admin\n" if robots else b"<h1>Demo lab site</h1>"
        self.send_response(200)
        self.send_header("Content-Type", "text/plain" if robots else "text/html")
        self.send_header("Set-Cookie", "session=demo-value")
        self.send_header("X-Powered-By", "DemoLab/1.0")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    print("Demo target on http://127.0.0.1:8081  (Ctrl+C to stop)")
    ThreadingHTTPServer(("127.0.0.1", 8081), Handler).serve_forever()
