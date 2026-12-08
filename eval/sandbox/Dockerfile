# Freehand evaluation sandbox.
# Build context: the worktree root (not your home folder).
#   docker build -f eval/sandbox/Dockerfile -t harness-eval-freehand .
#
# The image has everything the eval runner needs: Python 3.12, Node 22, git, jq, uv, and
# freehand-ai pinned to 0.1.3.  It runs as a non-root user.  The API key enters only at run
# time through --env-file; it is never baked into the image.

FROM python:3.12-slim AS base

# ---- system packages ----
RUN apt-get update && apt-get install -y --no-install-recommends \
        git jq curl ca-certificates gnupg \
    && rm -rf /var/lib/apt/lists/*

# ---- Node 22 (LTS) ----
RUN curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && rm -rf /var/lib/apt/lists/*

# ---- uv (fast Python package manager) ----
RUN pip install --no-cache-dir uv

# ---- Freehand, pinned ----
RUN uv pip install --system --no-cache freehand-ai==0.1.3

# ---- Claude Code CLI (for the grader, not for the agent under test) ----
RUN npm install -g @anthropic-ai/claude-code@2.1.339

# ---- sandbox marker: the runner refuses --agent freehand without this file ----
RUN echo "freehand-eval-sandbox" > /etc/freehand-sandbox

# ---- non-root user ----
RUN useradd -m -s /bin/bash evaluser

# ---- copy the repo (a clean snapshot, not a bind mount) ----
COPY --chown=evaluser:evaluser . /home/evaluser/workspace

# Pre-install npm dependencies (as root, so playwright can install system deps next).
RUN cd /home/evaluser/workspace/eval/app && npm ci --ignore-scripts 2>/dev/null

# Playwright Chromium for screenshot rendering (UI review tasks need it; ~150 MB).
# install-deps needs root for apt; the browser itself is installed as evaluser below.
RUN cd /home/evaluser/workspace/eval/app && npx playwright install-deps chromium

USER evaluser
WORKDIR /home/evaluser/workspace

# The build context may be a git worktree, whose .git is a file pointing at the main repo's
# .git/worktrees/<name> — which doesn't exist in the container.  Convert to a standalone repo
# so the eval runner's git rev-parse, git status and git archive work.
RUN rm -rf .git && \
    git init -q && \
    git add -A && \
    git -c user.name=sandbox -c user.email=sandbox@example.invalid commit -qm "sandbox snapshot"

# Install the Chromium binary as evaluser (system deps already installed above as root).
RUN cd eval/app && npx playwright install chromium

ENTRYPOINT ["eval/sandbox/entrypoint.sh"]
CMD ["python3", "eval/run.py", "dry-run", "--agent", "freehand"]
