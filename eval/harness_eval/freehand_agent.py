"""Runs one headless Freehand agent in a clean environment, the Freehand counterpart of agent.py.

Freehand differs from Claude Code in ways that shape this file:
- `freehand -p "..." --json` prints one JSON event per line on stdout (tool_start, tool_end, ...,
  then result).  The full record is the session under $FREEHAND_HOME/sessions/<id>/, including
  transcript.json and .state/meta.json with tokens and cost.
- Freehand has no --max-cost-usd CLI flag.  This launcher reads .state/meta.json while the run goes
  and kills the process when cost_usd exceeds the cap, like the Codex adapter polls session files.
- Freehand has no sandbox and no approval prompts: its bash tool runs with whatever permissions the
  process has.  Runs must be inside the Docker container (checked by the marker /etc/freehand-sandbox).
- Freehand loads AGENTS.md only in folders marked trusted in $FREEHAND_HOME/config.json.  In headless
  mode there is no prompt: an untrusted folder's AGENTS.md is silently skipped.  The runner writes the
  trust entry before each run, using git rev-parse --show-toplevel so the path matches Freehand's own
  project_key computation.
"""
import json
import os
import shutil
import subprocess
import time
from pathlib import Path

from . import agent
from .common import EvalError, env_flag, which_dirs

PROGRAMS = ['freehand', 'node', 'npm', 'npx', 'git', 'python3', 'jq']
SANDBOX_MARKER = Path('/etc/freehand-sandbox')
POLL_SECONDS = 5

# Freehand's review prompt: like Codex, it has no slash commands, so the review prompt points it at
# the command file and the agent definitions.
REVIEW_LOOP = (
    'Follow the review loop in `.claude/commands/review-loop.md`, reading `$ARGUMENTS` in it as `{spec}`. '
    'It is written for Claude Code; here is how its steps map to you.  Each agent it names is defined '
    'in `.claude/agents/<name>.md`.  Read each definition file before doing that agent\'s work: '
    '`reviewer`, each `system_reviewer_<card>`, then `fixer`.  Run the reviewers\' work first (you can '
    'do them one after another since you have one context window), then the fixer.')


def prompt_for(task: dict, has_harness: bool) -> str:
    """The same prompts as agent.prompt_for, except the harness arm's review: Freehand has no slash
    commands, so it is pointed at the command's file instead of /review-loop."""
    if task['kind'] == 'review' and has_harness:
        return f'{REVIEW_LOOP.format(spec=task["spec"])}\n\n{agent.PREAMBLE_REVIEW}'
    return agent.prompt_for(task, has_harness)


def check_sandbox() -> None:
    """Refuse to run Freehand outside the Docker container."""
    if not SANDBOX_MARKER.exists():
        raise EvalError(
            '--agent freehand requires the Docker sandbox.  The marker /etc/freehand-sandbox is '
            'missing, which means this is not the sandbox image.  Build and run the container with '
            'eval/sandbox/Dockerfile.  See eval/sandbox/README.md.')


def auth_mode() -> str:
    if env_flag('ANTHROPIC_API_KEY'):
        return 'api-key'
    return 'none'


def workspace_trust_key(ws: Path) -> str:
    """The path Freehand uses as the trust key: git rev-parse --show-toplevel in the workspace,
    so a symlinked temp folder can't cause a mismatch."""
    result = subprocess.run(['git', 'rev-parse', '--show-toplevel'], cwd=ws, capture_output=True,
                            text=True, timeout=10)
    if result.returncode == 0 and result.stdout.strip():
        return result.stdout.strip()
    # Not a git repo (shouldn't happen in the eval): fall back to resolved path.
    return str(ws.resolve())


def clean_env(run_dir: Path, ws: Path, trust: bool) -> dict:
    """HOME, PATH, USER, TMPDIR, FREEHAND_HOME and the API key.  A fresh FREEHAND_HOME is created
    for each run with no hooks, no saved sign-in, and the workspace trusted (or not)."""
    run_dir.mkdir(parents=True, exist_ok=True)
    home = run_dir / 'home'
    home.mkdir(exist_ok=True)
    freehand_home = run_dir / 'freehand_home'
    freehand_home.mkdir(parents=True, exist_ok=True)

    # Write trust config.  The key must match what Freehand's project_key() computes.
    config = {}
    if trust:
        config['projects'] = {workspace_trust_key(ws): 'trusted'}
    (freehand_home / 'config.json').write_text(json.dumps(config))

    tmp = run_dir / 'tmp'
    tmp.mkdir(exist_ok=True)
    empty = run_dir / 'empty.conf'
    empty.write_text('')
    env = {
        'HOME': str(home),
        'FREEHAND_HOME': str(freehand_home),
        'PATH': ':'.join(which_dirs(PROGRAMS) + ['/usr/bin', '/bin', '/usr/sbin', '/sbin']),
        'USER': os.environ.get('USER', 'eval'),
        'TMPDIR': str(tmp),
        'GIT_CONFIG_GLOBAL': str(empty),
        'npm_config_userconfig': str(empty),
        'npm_config_cache': str(tmp / 'npm-cache'),
    }
    if env_flag('ANTHROPIC_API_KEY'):
        env['ANTHROPIC_API_KEY'] = os.environ['ANTHROPIC_API_KEY']
    return env


def command(prompt: str, model: str) -> list:
    return [
        'freehand', '-p', prompt,
        '--json',
        '--provider', 'anthropic',
        '--model', model,
        '--api-key-env', 'ANTHROPIC_API_KEY',
    ]


def find_session_dir(freehand_home: Path, since: float) -> Path | None:
    """Find the session directory for a run that started after `since`."""
    sessions = freehand_home / 'sessions'
    if not sessions.is_dir():
        return None
    best = None
    best_mtime = 0.0
    for path in sessions.iterdir():
        if not path.is_dir():
            continue
        try:
            mtime = path.stat().st_mtime
        except OSError:
            continue
        if mtime >= since and mtime > best_mtime:
            best = path
            best_mtime = mtime
    return best


def session_cost(session_dir: Path) -> float | None:
    """Read the running cost from a session's .state/meta.json."""
    meta_path = session_dir / '.state' / 'meta.json'
    try:
        meta = json.loads(meta_path.read_text(encoding='utf-8'))
        if meta.get('cost_known'):
            return meta.get('cost_usd', 0.0)
    except (OSError, ValueError, KeyError):
        pass
    return None


def run_agent(ws: Path, run_dir: Path, prompt: str, model: str, max_usd: float,
              timeout_s: int) -> dict:
    """Runs Freehand in ws.  Writes the JSON event stream to run_dir/transcript.jsonl and copies
    the session directory to run_dir/session/."""
    transcript = run_dir / 'transcript.jsonl'
    stderr_path = run_dir / 'stderr.txt'
    env = clean_env(run_dir, ws, trust=True)
    freehand_home = Path(env['FREEHAND_HOME'])
    started = time.time()
    timed_out = False
    over_budget = False

    with open(transcript, 'w') as out, open(stderr_path, 'w') as err:
        process = subprocess.Popen(command(prompt, model), cwd=ws, env=env, stdout=out, stderr=err,
                                   stdin=subprocess.DEVNULL)
        while process.poll() is None:
            if time.time() - started > timeout_s:
                timed_out = True
                break
            time.sleep(POLL_SECONDS)
            session_dir = find_session_dir(freehand_home, started - 5)
            if session_dir:
                cost = session_cost(session_dir)
                if cost is not None and cost > max_usd:
                    over_budget = True
                    break
        if process.poll() is None:
            process.kill()
            process.wait()

    # Copy the session directory for transcript analysis.
    session_dir = find_session_dir(freehand_home, started - 5)
    session_copy = run_dir / 'session'
    if session_dir:
        shutil.copytree(session_dir, session_copy, dirs_exist_ok=True)

    return {
        'home_touched': [],  # always a throwaway home inside the container
        'exit_code': process.returncode,
        'timed_out': timed_out,
        'over_budget': over_budget,
        'wall_seconds': round(time.time() - started, 1),
        'auth': auth_mode(),
    }
