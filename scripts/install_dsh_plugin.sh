#!/usr/bin/env bash
# install_dsh_plugin.sh — Install isolated @deepseek-ai/dsh@0.3.0-rc.2 + dsh-plugin-anime-director.
# Never touches ~/.dsh so existing user environments stay 100% isolated.
#
# Usage:
#   DEEPSEEK_API_KEY="sk-..." bash scripts/install_dsh_plugin.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLUGIN_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
DIRECTOR_PROJECT_DIR="${DIRECTOR_PROJECT_DIR:-$(cd "$PLUGIN_ROOT/.." && pwd)/antigravity-anime-director}"
DSH_ROOT="${DSH_ROOT:-$PLUGIN_ROOT/.dsh-runtime}"
DSH_VERSION="${DSH_VERSION:-0.3.0-rc.2}"
RUNTIME_DIR="$DSH_ROOT/runtime"
DSH_HOME_DIR="$DSH_ROOT/dsh-home"

echo "==> [1/4] Preparing isolated @deepseek-ai/dsh@$DSH_VERSION in $RUNTIME_DIR"
mkdir -p "$RUNTIME_DIR" "$DSH_HOME_DIR"
chmod 700 "$DSH_HOME_DIR"

if [ ! -x "$RUNTIME_DIR/node_modules/.bin/dsh" ]; then
  (cd "$RUNTIME_DIR" && [ -f package.json ] || npm init -y >/dev/null && npm install "@deepseek-ai/dsh@$DSH_VERSION")
fi
DSH_BIN="$RUNTIME_DIR/node_modules/.bin/dsh"

if [ ! -f "$DSH_ROOT/.env" ]; then
  if [ -z "${DEEPSEEK_API_KEY:-}" ]; then
    echo "ERROR: Please pass DEEPSEEK_API_KEY env var on first install." >&2
    exit 1
  fi
  printf 'DEEPSEEK_API_KEY=%s\n' "$DEEPSEEK_API_KEY" > "$DSH_ROOT/.env"
  chmod 600 "$DSH_ROOT/.env"
fi

echo "==> [2/4] Registering dsh-plugin-anime-director into isolated headless profile..."
export DSH_HOME="$DSH_HOME_DIR"
"$DSH_BIN" plugin --profile headless add "file:$PLUGIN_ROOT"
mkdir -p "$DSH_HOME_DIR/profiles/headless"
sed "s|__DIRECTOR_PROJECT_DIR__|$DIRECTOR_PROJECT_DIR|g" \
  "$PLUGIN_ROOT/deploy/cordis.patch.yml" \
  > "$DSH_HOME_DIR/profiles/headless/cordis.patch.yml"

echo "==> [3/4] Creating isolated dsh launcher script..."
cat > "$DSH_ROOT/run-dsh.sh" <<EOF
#!/usr/bin/env bash
set -euo pipefail
set -a; source "$DSH_ROOT/.env"; set +a
export DSH_HOME="$DSH_HOME_DIR"
export DIRECTOR_PROJECT_DIR="$DIRECTOR_PROJECT_DIR"
exec "$DSH_BIN" --profile headless --json -
EOF
chmod 700 "$DSH_ROOT/run-dsh.sh"

echo "==> [4/4] Installed cleanly!"
echo "  Isolated dsh runner : $DSH_ROOT/run-dsh.sh"
echo "  Project workspace   : $DIRECTOR_PROJECT_DIR"
echo "  Start Studio UI     : python3 $PLUGIN_ROOT/studio/server.py"
