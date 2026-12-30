#!/usr/bin/env bash
# Tous les contrôles : physique (Node), cohérence des séances, génération, navigateur (Chromium via Playwright).
set -e
cd "$(dirname "$0")/.."
echo "== Physique (Node) =="; node --test tests/physics.test.mjs 2>&1 | grep -E "^# (tests|pass|fail)"
echo "== Séances (lint) =="; python3 tools/lint.py && python3 tools/check_refs.py
echo "== Génération =="; python3 tools/build.py
echo "== Navigateur (pages, apps, liens) =="; python3 tests/smoke.py 2>&1 | grep -v "GET /"
echo "== Fraîcheur des ressources générées =="; python3 tests/fresh.py
