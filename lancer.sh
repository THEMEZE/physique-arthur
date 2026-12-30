#!/usr/bin/env bash
# Lance le site en local : ./lancer.sh [port]   (équivalent de : cd web && python3 -m http.server 8000)
PORT="${1:-8000}"
cd "$(dirname "$0")/web" && echo "→ http://localhost:${PORT}" && exec python3 -m http.server "$PORT"
