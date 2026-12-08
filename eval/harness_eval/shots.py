"""Screenshots and browser checks for tasks with screens: what reading code can't show. A task opts in
with "shots" in task.json, naming a file in the task folder that builds the screens to render with
sample data. The renderer runs code the agent wrote, so it gets the scorer's clean environment."""
import json
import os
from pathlib import Path

from . import agent
from .common import EVAL_DIR, run

RENDERER = EVAL_DIR / 'harness_eval' / 'shots.mjs'


def take(task: dict, ws: Path, out_dir: Path, env_dir: Path) -> dict:
    """Renders the task's screens from the workspace into out_dir. Returns a summary: the browser,
    contrast problems found, pages wider than the screen, and an error if nothing could be rendered
    (a screen the run broke counts as an error, not as zero problems)."""
    env = agent.scoring_env(env_dir)
    # The throwaway home hides Playwright's own browsers; point at the real folder for the fallback.
    # On macOS the cache is ~/Library/Caches/ms-playwright; on Linux it's ~/.cache/ms-playwright.
    if 'PLAYWRIGHT_BROWSERS_PATH' in os.environ:
        env['PLAYWRIGHT_BROWSERS_PATH'] = os.environ['PLAYWRIGHT_BROWSERS_PATH']
    else:
        home = Path.home()
        mac = home / 'Library/Caches/ms-playwright'
        linux = home / '.cache/ms-playwright'
        env['PLAYWRIGHT_BROWSERS_PATH'] = str(mac if mac.is_dir() else linux)
    result = run(['node', str(RENDERER), str(ws), str(task['dir'] / task['shots']), str(out_dir)],
                 cwd=ws, env=env, timeout=300, check=False)
    try:
        data = json.loads(result.stdout.strip().splitlines()[-1])
    except (ValueError, IndexError):
        tail = (result.stdout + result.stderr).strip()[-600:]
        return {'error': tail or f'the renderer exited {result.returncode}', 'contrast_problems': None,
                'overflow_pages': None, 'files': []}
    shots = data['shots']
    return {
        'error': None,
        'browser': f'{data["browser"]} {data["browser_version"]}',
        'contrast_problems': sum(len(s['contrast']) for s in shots),
        'overflow_pages': sum(1 for s in shots if s['overflow']),
        'files': [s['file'] for s in shots],
    }
