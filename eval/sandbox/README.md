# Freehand evaluation sandbox

Runs `--agent freehand` evaluation tasks inside a Docker container.  Freehand has no sandbox and no
approval prompts: its bash tool runs with whatever permissions the process has, so it must never run
on the host.

## Prerequisites

Docker Desktop (or Docker Engine) running.

## Create the API key file

Create `eval/sandbox/.env` yourself (git-ignored) with one line:

```
ANTHROPIC_API_KEY=sk-ant-api03-YOUR-KEY-HERE
```

Never let anyone else create this file for you, and never paste the key into a prompt.

## Build the image

From the worktree root (not your home folder):

```bash
docker build -f eval/sandbox/Dockerfile -t harness-eval-freehand .
```

The build context is the worktree.  `.dockerignore` excludes `.git/`, `node_modules/`,
`eval/runs/`, and `sandbox/.env`.  The API key is not in the image.

## Run

The only mount is the output folder, read-write.  No Docker socket, no `--privileged`, no host
network.

```bash
# Dry run (no model calls, no API key needed)
docker run --rm \
  --memory=4g --cpus=2 \
  --cap-drop=ALL --security-opt no-new-privileges --pids-limit 512 \
  -v "$(pwd)/eval/runs:/home/evaluser/workspace/eval/runs" \
  harness-eval-freehand

# Real run (review and security tasks, 2 runs each)
docker run --rm \
  --memory=8g --cpus=4 \
  --cap-drop=ALL --security-opt no-new-privileges --pids-limit 512 \
  --env-file eval/sandbox/.env \
  -v "$(pwd)/eval/runs:/home/evaluser/workspace/eval/runs" \
  harness-eval-freehand \
  python3 eval/run.py run --agent freehand --tasks review security --runs 2 --max-usd-total 40
```

## What the container gets

| Resource | Policy |
|---|---|
| Files | A `COPY` of the worktree at build time; no bind mounts except the output folder |
| User | `evaluser` (non-root, uid 1000) |
| Docker socket | Not mounted |
| Privileged mode | No |
| Capabilities | All dropped (`--cap-drop=ALL`) |
| Privilege escalation | Blocked (`--security-opt no-new-privileges`) |
| PID limit | 512 (`--pids-limit 512`) |
| Network | Outbound only (default bridge). Could be tightened to the Anthropic API and npm registry later |
| Memory / CPU | Set at `docker run` time (`--memory`, `--cpus`) |
| API key | Environment variable at run time only (`--env-file`); never in the image |

## Security notes

- **Network tightening (not built yet):** outbound access could be restricted to
  `api.anthropic.com` and `registry.npmjs.org` with a custom Docker network and iptables rules, or
  a firewall proxy.  For now, the container has full outbound access on the default bridge network.
- **No `--privileged`, no `--cap-add`:** the container runs with default capabilities only.
- The image sets `/etc/freehand-sandbox` as a marker file.  The eval runner refuses `--agent
  freehand` unless that file exists, so the agent cannot accidentally be run on the host.
