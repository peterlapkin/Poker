# Poker Trainer
Запуск: выложите файлы в корень сайта (GitHub Pages) или `python -m http.server` и откройте http://localhost:8000
Файлы: index.html, engine.js (движок+оценщик), bots.js, history.js, play.js, sw.js, manifest.json, icon-*.png
Тесты: `sh run_all.sh 100000` (node), браузерные: `python3 browser_test.py` (Playwright+Chromium)
При обновлении кода повышайте версию кэша в sw.js (сейчас pt-v4).
