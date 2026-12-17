#!/bin/bash
# Double-click to play: starts a local server for this folder and opens the game in Google Chrome.
# Keep this Terminal window open while playing; close it (or press Ctrl+C) to stop the server.
cd "$(dirname "$0")"
PORT=8137
while lsof -i :$PORT >/dev/null 2>&1; do PORT=$((PORT+1)); done
echo "Tai Kwong Cinema — serving on http://localhost:$PORT"
python3 -m http.server $PORT >/dev/null 2>&1 &
SERVER=$!
trap "kill $SERVER 2>/dev/null" EXIT
for i in $(seq 1 30); do curl -s "http://localhost:$PORT/" >/dev/null && break; sleep 0.2; done
if [ -d "/Applications/Google Chrome.app" ]; then
  open -a "Google Chrome" "http://localhost:$PORT/"
else
  echo "Google Chrome not found — opening your default browser instead."; open "http://localhost:$PORT/"
fi
echo "Playing. Close this window to stop the game server."
wait $SERVER
