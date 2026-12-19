# saturn

## Local brain

Saturn uses the shared offline **Local Brain** (Qwen on this PC + Prepper Library, Maps and Kiwix),
which lives in the Diana repo under `local-brain/`. Saturn connects with its own key
(`%USERPROFILE%\LocalAI\keys\saturn.key`) and only sees the sources granted to it in
`%USERPROFILE%\LocalAI\brain.toml` under `[projects.saturn]`.

`brain_client.py` in this repo is the client (standard library only):

```python
from brain_client import BrainClient
saturn = BrainClient("saturn")
r = saturn.ask("What are the signs of hypothermia?")
print(r["answer"])
for s in r["sources"]:
    print(s["n"], s["title"], s["ref"])
```

From a terminal: `python brain_client.py saturn "your question"`.
Start the brain first with `%USERPROFILE%\LocalAI\Start-LocalBrain.ps1`.
