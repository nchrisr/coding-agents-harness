#!/usr/bin/env bash
# Container entrypoint for the Freehand evaluation sandbox.
# Runs the command passed as arguments (default: dry-run).
set -euo pipefail

# Safety: refuse to run if the sandbox marker is missing (paranoia check).
if [ ! -f /etc/freehand-sandbox ]; then
    echo "ERROR: /etc/freehand-sandbox is missing; this is not the sandbox image." >&2
    exit 2
fi

# Never print the API key.
if [ -n "${ANTHROPIC_API_KEY:-}" ]; then
    echo "API key is set (not printed)." >&2
fi

exec "$@"
