#!/usr/bin/env bash
# deploy.sh — pull, install, build and restart the Next.js frontend
# Usage: bash deploy.sh [--clean]
#   --clean   wipe node_modules and .next before installing (use when deps are broken)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

CLEAN=false
for arg in "$@"; do
    [[ "$arg" == "--clean" ]] && CLEAN=true
done

log()  { echo -e "\n\033[1;34m[deploy]\033[0m $*"; }
ok()   { echo -e "\033[1;32m  ✔\033[0m  $*"; }
warn() { echo -e "\033[1;33m  !\033[0m  $*"; }
die()  { echo -e "\033[1;31m  ✖\033[0m  $*" >&2; exit 1; }

# ── 1. Pull latest code ───────────────────────────────────────────────────────
log "Pulling latest code..."
git fetch origin
LOCAL=$(git rev-parse HEAD)
REMOTE=$(git rev-parse "@{u}" 2>/dev/null || echo "")

if [[ -z "$REMOTE" ]]; then
    warn "No upstream branch set — skipping pull."
elif [[ "$LOCAL" == "$REMOTE" ]]; then
    ok "Already up to date ($LOCAL)."
else
    git pull --ff-only || die "git pull failed. Resolve conflicts manually then re-run."
    ok "Pulled to $(git rev-parse --short HEAD)."
fi

# ── 2. Env file check ─────────────────────────────────────────────────────────
log "Checking .env..."
if [[ ! -f ".env" ]]; then
    if [[ -f ".env.example" ]]; then
        cp .env.example .env
        warn ".env was missing — copied from .env.example. Fill in real values before continuing."
        exit 1
    else
        die ".env not found and no .env.example to copy from."
    fi
fi

# Warn if the critical server-side API_URL is not set
if ! grep -qE "^API_URL=.+" .env 2>/dev/null; then
    warn "API_URL is not set in .env — server actions will fall back to NEXT_PUBLIC_API_URL (HTTPS)."
    warn "Set API_URL=http://localhost:7004/api to avoid self-signed cert errors."
fi
ok ".env present."

# ── 3. Clean artefacts if requested or if node_modules looks broken ───────────
MODULE_OK=true
node -e "require('./node_modules/next')" 2>/dev/null || MODULE_OK=false

if [[ "$CLEAN" == true ]]; then
    log "Clean flag set — removing node_modules and .next..."
    rm -rf node_modules .next
    ok "Removed node_modules and .next."
elif [[ "$MODULE_OK" == false ]]; then
    warn "node_modules appears broken — removing and reinstalling automatically."
    rm -rf node_modules .next
fi

# ── 4. Install dependencies ───────────────────────────────────────────────────
log "Installing dependencies..."
npm ci --prefer-offline 2>/dev/null || npm ci
ok "Dependencies installed."

# ── 5. Build ──────────────────────────────────────────────────────────────────
log "Building Next.js app..."
# Remove stale build cache so Server Action IDs are always fresh
rm -rf .next
npm run build || die "Build failed. Check the output above."
ok "Build complete."

# ── 6. Restart the process ───────────────────────────────────────────────────
log "Restarting app..."

if command -v pm2 &>/dev/null; then
    APP_NAME="taskpilot-frontend"
    if pm2 describe "$APP_NAME" &>/dev/null; then
        pm2 reload "$APP_NAME" --update-env
        ok "Reloaded pm2 process '$APP_NAME'."
    else
        pm2 start npm --name "$APP_NAME" -- start
        pm2 save
        ok "Started new pm2 process '$APP_NAME'."
    fi
else
    warn "pm2 not found. Run manually: npm start"
    warn "Install pm2 for zero-downtime restarts: npm i -g pm2"
fi

log "Frontend deploy done."
