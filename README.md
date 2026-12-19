# saturn

## Hephaestus

Saturn uses the shared offline **Hephaestus** (Qwen on this PC + Prepper Library, Maps and Kiwix),
which lives in the Diana repo under `hephaestus/`. Saturn connects with its own key
(`%USERPROFILE%\Hephaestus\keys\saturn.key`) and only sees the sources granted to it in
`%USERPROFILE%\Hephaestus\hephaestus.toml` under `[projects.saturn]`.

`hephaestus_client.py` in this repo is the client (standard library only):

```python
from hephaestus_client import HephaestusClient
saturn = HephaestusClient("saturn")
r = saturn.ask("What are the signs of hypothermia?")
print(r["answer"])
for s in r["sources"]:
    print(s["n"], s["title"], s["ref"])
```

From a terminal: `python hephaestus_client.py saturn "your question"`.
Start Hephaestus first with `%USERPROFILE%\Hephaestus\Start-Hephaestus.ps1`.
