#!/bin/bash
# Double-click to run Leverage in the browser.
# This file stays with the app folder. Put the folder at:
# /Users/jonathome/Desktop/Leverage App
cd "$(dirname "$0")" || exit 1

export PATH="/opt/homebrew/bin:/usr/local/bin:${PATH}"
if [[ -s "${HOME}/.nvm/nvm.sh" ]]; then
  # shellcheck disable=SC1091
  source "${HOME}/.nvm/nvm.sh"
fi

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Node.js is not on the PATH. Install it from https://nodejs.org and double-click again."
  if command -v osascript >/dev/null 2>&1; then
    osascript -e 'display dialog "Install Node.js from nodejs.org, then double-click Start Leverage again." buttons {"OK"} with title "Leverage"'
  fi
  exit 1
fi

mkdir -p data
if [[ ! -d node_modules/next ]]; then
  echo "Installing Leverage. The first run takes a minute."
  npm install || exit 1
fi

url="http://127.0.0.1:3000"
if curl -sf -o /dev/null --max-time 2 "${url}/login"; then
  if command -v open >/dev/null 2>&1; then
    open "${url}"
  else
    echo "Already running at ${url}"
  fi
  exit 0
fi

echo "Starting Leverage. The browser opens when it is ready."
npm run dev -- --hostname 127.0.0.1 --port 3000 > data/dev.log 2>&1 &
pid=$!
cleanup() {
  kill "${pid}" >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

ready=0
for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40; do
  if curl -sf -o /dev/null --max-time 1 "${url}/login"; then
    ready=1
    break
  fi
  if ! kill -0 "${pid}" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

if [[ "${ready}" -ne 1 ]]; then
  echo "Leverage did not start. The last lines of data/dev.log:"
  tail -n 40 data/dev.log || true
  exit 1
fi

if command -v open >/dev/null 2>&1; then
  open "${url}"
else
  echo "Open ${url}"
fi

echo "Leverage is at ${url}. Close this window to stop it."
wait "${pid}"
