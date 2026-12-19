"""Drop-in client for the Hephaestus gateway. Standard library only, so any project can copy it.

    from hephaestus_client import HephaestusClient
    heph = HephaestusClient("diana")              # key read from %USERPROFILE%\\Hephaestus\\keys\\diana.key
    r = heph.ask("How do I purify water without power?")
    print(r["answer"]); print(r["sources"])

Settings (all optional): HEPHAESTUS_URL (default http://127.0.0.1:8800), HEPHAESTUS_KEY, HEPHAESTUS_HOME.
"""
from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from pathlib import Path


class HephaestusError(RuntimeError):
    pass


class HephaestusClient:
    def __init__(self, project: str, url: str | None = None, key: str | None = None, timeout: int = 900):
        self.project = project
        self.url = (url or os.environ.get("HEPHAESTUS_URL", "http://127.0.0.1:8800")).rstrip("/")
        self.timeout = timeout
        self.key = key or os.environ.get("HEPHAESTUS_KEY") or self._read_key()

    def _read_key(self) -> str:
        home = Path(os.environ.get("HEPHAESTUS_HOME", Path.home() / "Hephaestus"))
        f = home / "keys" / f"{self.project}.key"
        return f.read_text(encoding="utf-8").strip() if f.exists() else ""

    def _call(self, method: str, path: str, body: dict | None = None) -> dict:
        req = urllib.request.Request(
            f"{self.url}/v1/{self.project}/{path}",
            method=method,
            data=json.dumps(body).encode() if body is not None else None,
            headers={"Content-Type": "application/json", "X-Hephaestus-Key": self.key},
        )
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            detail = e.read().decode("utf-8", "ignore")
            raise HephaestusError(f"Hephaestus refused ({e.code}): {detail}") from None
        except urllib.error.URLError as e:
            raise HephaestusError(f"Hephaestus not running at {self.url} ({e.reason}). Run Start-Hephaestus.") from None

    def ask(self, question: str, sources: list[str] | None = None, use_library: bool = True) -> dict:
        """Answer from the project's permitted sources. Returns answer, numbered sources, timing."""
        return self._call("POST", "ask", {"question": question, "sources": sources, "use_library": use_library})

    def search(self, query: str, sources: list[str] | None = None, limit: int = 5) -> list[dict]:
        """Raw passages from the permitted sources, no model call. Fast."""
        return self._call("POST", "search", {"query": query, "sources": sources, "limit": limit})["hits"]

    def status(self) -> dict:
        return self._call("GET", "status")


if __name__ == "__main__":
    import sys
    if len(sys.argv) < 3:
        print('usage: python hephaestus_client.py <project> "question"')
        raise SystemExit(2)
    r = HephaestusClient(sys.argv[1]).ask(" ".join(sys.argv[2:]))
    print(r["answer"])
    for s in r["sources"]:
        print(f"[{s['n']}] {s['title']} -> {s['ref']}")
