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
    MODULE_OK=false
    ok "Removed node_modules and .next."
elif [[ "$MODULE_OK" == false ]]; then
    warn "node_modules appears broken — removing automatically."
    rm -rf node_modules .next
fi

# ── 4. Install dependencies (skip if nothing changed) ─────────────────────────
HASH_FILE=".last_install_hash"
PKG_HASH=$(cat package.json package-lock.json 2>/dev/null | shasum | cut -d' ' -f1)
LAST_HASH=$(cat "$HASH_FILE" 2>/dev/null || echo "")

install_deps() {
    npm ci --prefer-offline 2>/dev/null || npm ci
    echo "$PKG_HASH" > "$HASH_FILE"
}

if [[ "$MODULE_OK" == false ]]; then
    log "Installing dependencies..."
    install_deps
    ok "Dependencies installed."
elif [[ "$PKG_HASH" != "$LAST_HASH" ]]; then
    log "package.json changed — installing dependencies..."
    install_deps
    ok "Dependencies installed."
else
    ok "Dependencies up to date — skipping install."
fi

# ── 5. Build ──────────────────────────────────────────────────────────────────
log "Building Next.js app..."
# Remove stale build cache so Server Action IDs are always fresh
rm -rf .next
BUILD_LOG="$(mktemp)"
if npm run build 2>&1 | tee "$BUILD_LOG"; then
    ok "Build complete."
else
    warn "Build failed — retrying after fresh npm install..."
    rm -rf node_modules
    install_deps
    if npm run build 2>&1 | tee "$BUILD_LOG"; then
        ok "Build complete (after reinstall)."
    else
        echo ""
        echo -e "\033[1;31m── Build error output ──────────────────────────────────\033[0m" >&2
        cat "$BUILD_LOG" >&2
        echo -e "\033[1;31m────────────────────────────────────────────────────────\033[0m" >&2
        rm -f "$BUILD_LOG"
        die "Build failed after reinstall. See errors above."
    fi
fi
rm -f "$BUILD_LOG"

# ── 6. Restart the process ───────────────────────────────────────────────────
log "Restarting app..."

if command -v pm2 &>/dev/null; then
    # Detect the existing process by its working directory — works regardless of what it was named.
    DETECTED=$(node -e "
        try {
            const procs = JSON.parse(require('child_process').execSync('pm2 jlist').toString());
            const p = procs.find(p => p.pm2_env && p.pm2_env.pm_cwd === process.argv[1]);
            process.stdout.write(p ? p.name : '');
        } catch(e) { process.stdout.write(''); }
    " "$SCRIPT_DIR" 2>/dev/null)

    if [[ -n "$DETECTED" ]]; then
        pm2 restart "$DETECTED" --update-env
        ok "Restarted existing pm2 process '$DETECTED'."
    else
        FALLBACK="taskpilot-frontend"
        pm2 start npm --name "$FALLBACK" -- start
        pm2 save
        ok "Started new pm2 process '$FALLBACK'."
    fi
else
    warn "pm2 not found. Run manually: npm start"
    warn "Install pm2 for zero-downtime restarts: npm i -g pm2"
fi

log "Frontend deploy done."
