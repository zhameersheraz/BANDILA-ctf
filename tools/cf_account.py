"""List the Cloudflare zones and the pages projects on the account.

The token is read from the local wrangler login and never printed.
"""

import json
import pathlib
import re
import urllib.request

cfg = pathlib.Path(
    r"C:\Users\ASUS\AppData\Roaming\xdg.config\.wrangler\config\default.toml"
).read_text(encoding="utf-8")
token = re.search(r'oauth_token\s*=\s*"([^"]+)"', cfg).group(1)
account = re.search(r'account_id\s*=\s*"([^"]+)"', cfg)
account = account.group(1) if account else "d3170dfc1adc7fc25dcf53d85b9964d4"


def api(path):
    req = urllib.request.Request(
        f"https://api.cloudflare.com/client/v4{path}",
        headers={"Authorization": f"Bearer {token}"},
    )
    with urllib.request.urlopen(req, timeout=45) as r:
        return json.load(r)


print("--- zones ---")
z = api("/zones")
if z.get("success"):
    for zone in z["result"]:
        print(f"  {zone['name']}  status={zone['status']}  paused={zone.get('paused')}  id={zone['id']}")
        for ns in zone.get("name_servers", [])[:2]:
            print(f"      ns {ns}")
else:
    print("  ", z.get("errors"))

print("--- pages projects ---")
try:
    p = api(f"/accounts/{account}/pages/projects")
    if p.get("success"):
        for proj in p["result"]:
            print(f"  {proj['name']}  {proj.get('subdomain')}.pages.dev  domains={proj.get('domains')}")
    else:
        print("  ", p.get("errors"))
except Exception as e:
    print("  error", e)
