#!/usr/bin/env bash
# Roda os testes no Chrome headless; sai com erro se algo falhar. Adaptado de ultima-agora/tests/run.sh.
# Precisa de python3, node e Chrome/Chromium (CHROME=/caminho para outro).
set -u
cd "$(dirname "$0")/.."

CHROME="${CHROME:-$(command -v google-chrome || command -v chromium || command -v chromium-browser || true)}"
[ -n "$CHROME" ] || { echo "Chrome/Chromium não encontrado (defina CHROME=...)" >&2; exit 2; }

for arquivo in $(find src tests -name '*.js' -not -path '*/vendor/*'); do
    node --check "$arquivo" || exit 1
done
tools/gerar_precache.py --check || exit 1

PORTA="${PORTA:-8792}"
PORTA_DEPURACAO="${PORTA_DEPURACAO:-9335}"
PERFIL=$(mktemp -d)
tests/gerar_som.py "$PERFIL/corda.wav" || exit 1
python3 -m http.server "$PORTA" >/dev/null 2>&1 &
SERVIDOR=$!
"$CHROME" --headless=new --no-sandbox --disable-gpu --autoplay-policy=no-user-gesture-required --user-data-dir="$PERFIL" \
    --use-fake-device-for-media-stream --use-fake-ui-for-media-stream --use-file-for-fake-audio-capture="$PERFIL/corda.wav" \
    --remote-debugging-port="$PORTA_DEPURACAO" "http://localhost:$PORTA/tests/" >/dev/null 2>&1 &
NAVEGADOR=$!
trap 'kill $SERVIDOR $NAVEGADOR 2>/dev/null; wait $NAVEGADOR 2>/dev/null; rm -rf "$PERFIL"' EXIT

TITULO=""
for _ in $(seq 1 120); do
    TITULO=$(curl -s "http://localhost:$PORTA_DEPURACAO/json" 2>/dev/null | python3 -c '
import sys, json
try:
    for t in json.load(sys.stdin):
        if t.get("url", "").endswith("/tests/") and t["title"].split(" ")[0] in ("PASS", "FAIL"):
            print(t["title"]); break
except Exception:
    pass')
    [ -n "$TITULO" ] && break
    sleep 0.5
done

[ -n "$TITULO" ] || { echo "Tempo esgotado: os testes não terminaram" >&2; exit 1; }
echo "$TITULO" | sed 's/ | /\n  falhou: /;s/ || /\n  falhou: /g'
[ "${TITULO%% *}" = "PASS" ]
