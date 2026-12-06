"""Clear the score board so the new batch starts empty."""

import json
import pathlib
import re
import urllib.parse
import urllib.request

CFG = pathlib.Path(
    r"C:\Users\ASUS\AppData\Roaming\xdg.config\.wrangler\config\default.toml"
).read_text(encoding="utf-8")
TOKEN = re.search(r'oauth_token\s*=\s*"([^"]+)"', CFG).group(1)
ACCOUNT = "d3170dfc1adc7fc25dcf53d85b9964d4"
NS = "bdfdef9739dc476ab9f9d73403583a10"
BASE = f"https://api.cloudflare.com/client/v4/accounts/{ACCOUNT}/storage/kv/namespaces/{NS}/keys"


def api(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(
        BASE + path,
        data=data,
        method=method,
        headers={
            "Authorization": f"Bearer {TOKEN}",
            "content-type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=45) as r:
        return json.load(r)


listing = api("GET", "?limit=1000")
keys = [k["name"] for k in listing.get("result", [])]
print(f"{len(keys)} keys in the namespace")
if keys:
    bulk = f"https://api.cloudflare.com/client/v4/accounts/{ACCOUNT}/storage/kv/namespaces/{NS}/bulk"
    req = urllib.request.Request(
        bulk,
        data=json.dumps({"keys": keys}).encode(),
        method="DELETE",
        headers={
            "Authorization": f"Bearer {TOKEN}",
            "content-type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=45) as r:
        out = json.load(r)
    print("  removed", len(keys), "keys", out.get("success"))
print("done")
