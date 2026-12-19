#!/usr/bin/env bash
# Opens Leverage as its own desktop window on this machine.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# A second click raises the window that is already open.
if command -v xdotool >/dev/null 2>&1; then
  existing="$(xdotool search --class leverage 2>/dev/null | head -n 1 || true)"
  if [[ -n "${existing}" ]]; then
    xdotool windowactivate "$existing" >/dev/null 2>&1 || true
    exit 0
  fi
fi

if ! curl -sf -o /dev/null --max-time 2 http://127.0.0.1:3000/login; then
  SESSION="leverage-dev"
  if ! tmux -f /exec-daemon/tmux.portal.conf has-session -t "=$SESSION" 2>/dev/null; then
    tmux -f /exec-daemon/tmux.portal.conf new-session -d -s "$SESSION" -c "$ROOT" -- "${SHELL:-bash}" -l
  fi
  tmux -f /exec-daemon/tmux.portal.conf send-keys -t "$SESSION:0.0" 'npm run dev -- --hostname 0.0.0.0 --port 3000' C-m
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    if curl -sf -o /dev/null --max-time 2 http://127.0.0.1:3000/login; then
      break
    fi
    sleep 1
  done
fi

exec /usr/local/bin/google-chrome \
  --class=leverage \
  --app=http://127.0.0.1:3000/tools \
  --user-data-dir="${HOME}/.config/leverage-desktop" \
  --no-first-run \
  --no-default-browser-check \
  --disable-default-apps \
  --no-sandbox \
  --disable-dev-shm-usage \
  --window-size=1280,840
