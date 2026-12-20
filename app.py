import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import account 

class account_handler(SimpleHTTPRequestHandler):
    def send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/":
            self.path = "/login.html"
        return super().do_GET()

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        d = json.loads(self.rfile.read(length) or b"{}")

        try:
            if self.path == "/api/register":
                msg = account.register_func(
                    d["email"],
                    d["password"],
                    d["display_name"],
                    d["currency"],
                    d["monthly_income"],
                )
                return self.send_json(201, {"message": msg})

            if self.path == "/api/login":
                msg = account.login(d["email"], d["password"])
                profile = account.get_profile(d["email"]) or {}
                return self.send_json(200, {
                    "message": msg,
                    "email": d["email"],
                    "profile": {
                        "display_name": profile.get("display_name", ""),
                        "currency": profile.get("currency", "USD"),
                        "monthly_income": profile.get("monthly_income", 0.0),
                    },
                })
            

            if self.path == "/api/profile":
                msg = account.update_profile(
                    d["email"],
                    d["display_name"],
                    d["currency"],
                    d["monthly_income"],
                )

                return self.send_json(200, {"message": msg})

            return self.send_json(404, {"error": "Not found."})
        except (KeyError, ValueError) as exc:
            return self.send_json(400, {"error": str(exc)})


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 5000), account_handler).serve_forever()
                
            