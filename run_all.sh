#!/bin/sh
# Полный набор тестов. Браузерный тест требует: pip install playwright && playwright install chromium
set -e
node tests.js; node tests-engine.js; node tests-history.js; node tests-bots.js ${1:-100000}
[ "$2" = "browser" ] && python3 browser_test.py || true
