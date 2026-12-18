#!/usr/bin/env python3
"""Read the public GrayDove Standard version from Google's update service."""

import argparse
import json
import re
import sys
from datetime import datetime, timezone
from urllib.parse import urlencode
from urllib.request import urlopen
from xml.etree import ElementTree


ITEM_ID = "nclbdhaenlgemeljnnieohoaneebplod"
UPDATE_URL = "https://update.googleapis.com/service/update2/crx"
MAX_RESPONSE_BYTES = 64 * 1024


def version_tuple(value):
    if not re.fullmatch(r"(?:0|[1-9][0-9]{0,4})(?:\.(?:0|[1-9][0-9]{0,4})){0,3}", value):
        raise ValueError(f"Invalid Chrome extension version: {value!r}")
    parts = tuple(map(int, value.split(".")))
    if max(parts) > 65535 or not any(parts):
        raise ValueError(f"Invalid Chrome extension version: {value!r}")
    return parts + (0,) * (4 - len(parts))


def read_update(data):
    if len(data) > MAX_RESPONSE_BYTES:
        raise ValueError("Google update response is too large")
    root = ElementTree.fromstring(data)
    apps = [app for app in root.findall("{*}app") if app.get("appid") == ITEM_ID]
    if len(apps) != 1 or apps[0].get("status") != "ok":
        raise ValueError("Google did not confirm the GrayDove Standard item")
    updates = apps[0].findall("{*}updatecheck")
    if len(updates) != 1 or updates[0].get("status") != "ok":
        raise ValueError("Google did not return a published version for this Chrome version")
    version = updates[0].get("version", "")
    version_tuple(version)
    return version


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chrome-version", default="155.0.8059.39", help="Chrome client version sent to Google")
    parser.add_argument("--candidate", help="Fail if this version does not exceed the public version")
    args = parser.parse_args()
    if not re.fullmatch(r"[0-9]+(?:\.[0-9]+){3}", args.chrome_version):
        parser.error("--chrome-version must be a four-part Chrome version")
    try:
        candidate = version_tuple(args.candidate) if args.candidate is not None else None
        query = urlencode({
            "response": "updatecheck", "prodversion": args.chrome_version,
            "acceptformat": "crx3", "x": f"id={ITEM_ID}&uc",
        })
        with urlopen(f"{UPDATE_URL}?{query}", timeout=12) as response:
            published = read_update(response.read(MAX_RESPONSE_BYTES + 1))
    except (OSError, ValueError, ElementTree.ParseError) as error:
        print(f"GrayDove public version unavailable: {error}", file=sys.stderr)
        return 1

    result = {
        "itemId": ITEM_ID, "publishedVersion": published, "source": UPDATE_URL,
        "chromeVersion": args.chrome_version, "observedAt": datetime.now(timezone.utc).isoformat(),
    }
    if candidate is not None:
        result["candidateVersion"] = args.candidate
        result["candidateExceedsPublished"] = candidate > version_tuple(published)
    print(json.dumps(result))
    return 1 if result.get("candidateExceedsPublished") is False else 0


if __name__ == "__main__":
    sys.exit(main())
