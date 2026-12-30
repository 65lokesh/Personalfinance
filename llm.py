import json, pathlib, urllib.request, urllib.error
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

KEY = ""
for line in pathlib.Path(__file__).with_name(".env").read_text().splitlines():
    if line.startswith("GEMINI_API_KEY="):
        KEY = line.split("=", 1)[1].strip().strip("\"'")

MODELS = ["gemini-flash-lite-latest", "gemini-flash-latest"]

def ask_gemini(body):
    error = "No GEMINI_API_KEY found in .env"
    for model in MODELS if KEY else []:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        req = urllib.request.Request(url, data=body, headers={
            "Content-Type": "application/json", "x-goog-api-key": KEY})
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                data = json.load(res)
            parts = data["candidates"][0]["content"]["parts"]
            if any(p.get("text") for p in parts):
                return 200, data
            error = "Gemini sent an empty answer"
        except urllib.error.HTTPError as e:
            error = f"{e.code}: {e.read().decode()[:300]}"
        except Exception as e:
            error = str(e)
        print(model, "failed:", error)
    return 502, {"error": {"message": error}}

class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        status, data = ask_gemini(body)
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

print("Key loaded" if KEY else "Key missing", "- running on port 8000")
ThreadingHTTPServer(("127.0.0.1", 8000), Handler).serve_forever()
