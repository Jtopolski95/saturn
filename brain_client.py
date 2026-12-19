"""Drop-in client for the Local Brain gateway. Standard library only, so any project can copy it.

    from brain_client import BrainClient
    brain = BrainClient("diana")              # key read from %USERPROFILE%\\LocalAI\\keys\\diana.key
    r = brain.ask("How do I purify water without power?")
    print(r["answer"]); print(r["sources"])

Settings (all optional): BRAIN_URL (default http://127.0.0.1:8800), BRAIN_KEY, LOCALAI_HOME.
"""
from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from pathlib import Path


class BrainError(RuntimeError):
    pass


class BrainClient:
    def __init__(self, project: str, url: str | None = None, key: str | None = None, timeout: int = 900):
        self.project = project
        self.url = (url or os.environ.get("BRAIN_URL", "http://127.0.0.1:8800")).rstrip("/")
        self.timeout = timeout
        self.key = key or os.environ.get("BRAIN_KEY") or self._read_key()

    def _read_key(self) -> str:
        home = Path(os.environ.get("LOCALAI_HOME", Path.home() / "LocalAI"))
        f = home / "keys" / f"{self.project}.key"
        return f.read_text(encoding="utf-8").strip() if f.exists() else ""

    def _call(self, method: str, path: str, body: dict | None = None) -> dict:
        req = urllib.request.Request(
            f"{self.url}/v1/{self.project}/{path}",
            method=method,
            data=json.dumps(body).encode() if body is not None else None,
            headers={"Content-Type": "application/json", "X-Brain-Key": self.key},
        )
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            detail = e.read().decode("utf-8", "ignore")
            raise BrainError(f"Brain refused ({e.code}): {detail}") from None
        except urllib.error.URLError as e:
            raise BrainError(f"Brain not running at {self.url} ({e.reason}). Run Start-LocalBrain.") from None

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
        print('usage: python brain_client.py <project> "question"')
        raise SystemExit(2)
    r = BrainClient(sys.argv[1]).ask(" ".join(sys.argv[2:]))
    print(r["answer"])
    for s in r["sources"]:
        print(f"[{s['n']}] {s['title']} -> {s['ref']}")
