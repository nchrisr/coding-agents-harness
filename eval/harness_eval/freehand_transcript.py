"""Reads a Freehand run: what it cost, and proof that what was tested actually ran.  The Freehand
counterpart of transcript.py, giving the same summary fields so the runner and the scorer treat
both agents alike.

The record is:
- The JSON event stream in transcript.jsonl (from `freehand -p --json`), with tool_start, tool_end,
  text, result events.
- The session directory copied to session/, with transcript.json (conversation history),
  config.json (runtime settings), and .state/meta.json (tokens, cost, turns).

What the harness gives Freehand, and what is checked instead of Claude Code's proofs:
- Instructions: Freehand loads AGENTS.md itself, in folders marked trusted.  Proof: the first model
  request in transcript.json contains the AGENTS.md canary string.  (Claude Code: agents and
  commands listed in the init event.)
- Stop hook: the harness has no Freehand hook; AGENTS.md tells the agent to run `npm run check`
  before saying it's done.  That is the agent's choice, not setup, so it's recorded (checks_ran),
  not required.  (Claude Code: the Stop hook must have run.)
- /review-loop and its subagents: Freehand has no slash commands and no subagent system.  The review
  prompt points Freehand at .claude/commands/review-loop.md and the agent files.  Proof: the agent
  read the reviewer definition file (visible in tool_end events for file reads or bash cat commands).
"""
import json
from pathlib import Path

from .transcript import outside_paths

# A distinctive line from AGENTS.md that proves the model received the project instructions.
# If the harness AGENTS.md title changes, update this.
AGENTS_CANARY = 'Shop library: agent instructions'

# A distinctive line from .claude/agents/reviewer.md, used to confirm the agent read it regardless
# of how (cat with full path, cd then cat, head, sed, etc.).  Checked in tool_end results.
REVIEWER_CANARY = 'System reviewers check each touched system card separately'


def read_jsonl(path: Path) -> list:
    events = []
    if not path.exists():
        return events
    for line in path.read_text(errors='replace').splitlines():
        line = line.strip()
        if not line.startswith('{'):
            continue
        try:
            events.append(json.loads(line))
        except ValueError:
            continue
    return events


def read_run(run_dir: Path) -> dict:
    """The event stream and the session directory of one run."""
    stream = read_jsonl(run_dir / 'transcript.jsonl')
    session_dir = run_dir / 'session'
    transcript_items = []
    meta = {}
    session_config = {}
    if session_dir.is_dir():
        transcript_path = session_dir / 'transcript.json'
        if transcript_path.exists():
            try:
                data = json.loads(transcript_path.read_text(encoding='utf-8'))
                items = data.get('items') if isinstance(data, dict) else data
                transcript_items = [it for it in items if isinstance(it, dict)]
            except (ValueError, OSError):
                pass
        meta_path = session_dir / '.state' / 'meta.json'
        if meta_path.exists():
            try:
                meta = json.loads(meta_path.read_text(encoding='utf-8'))
            except (ValueError, OSError):
                pass
        config_path = session_dir / 'config.json'
        if config_path.exists():
            try:
                session_config = json.loads(config_path.read_text(encoding='utf-8'))
            except (ValueError, OSError):
                pass
    return {
        'stream': stream,
        'transcript': transcript_items,
        'meta': meta,
        'config': session_config,
    }


def canary_in_transcript(transcript_items: list) -> bool:
    """Whether the AGENTS.md canary appears in the first model request (system prompt or first
    user message), proving the project instructions were loaded."""
    for item in transcript_items:
        content = item.get('content', '')
        if isinstance(content, list):
            content = ' '.join(str(part.get('text', '')) if isinstance(part, dict) else str(part)
                               for part in content)
        if AGENTS_CANARY in str(content):
            return True
    return False


def summarize(run: dict, over_budget: bool = False) -> dict:
    """The facts the scorer needs from one run, in transcript.summarize's shape."""
    stream = run['stream']
    meta = run['meta']
    session_config = run['config']

    # Parse the JSON event stream.
    result_event = None
    session_event = None
    tool_calls = []
    counts = {}
    checks_ran = False
    reviewer_read = False

    for event in stream:
        etype = event.get('type')
        if etype == 'session':
            session_event = event
        elif etype == 'tool_start':
            name = event.get('name', 'unknown')
            args = event.get('args', {})
            tool_calls.append({'name': name, 'input': args})
            counts[name] = counts.get(name, 0) + 1
            # tool_end has no args in Freehand's JSON stream; check commands here.
            cmd = str(args.get('command', ''))
            if 'npm run check' in cmd:
                checks_ran = True
            # Command-path fallback: catches `cat .claude/agents/reviewer.md`.
            if 'agents/reviewer.md' in cmd:
                reviewer_read = True
        elif etype == 'tool_end':
            # Content-based check: the reviewer.md canary in any tool result, regardless of
            # how the file was read (cd then cat, glob, head, sed, etc.).
            result_text = str(event.get('result', ''))
            if REVIEWER_CANARY in result_text:
                reviewer_read = True
        elif etype == 'result':
            result_event = event

    # Model: the session stream event has no model field; it's in session/config.json.
    # Version: in the session stream event.
    model_seen = session_config.get('model')
    freehand_version = session_event.get('version') if session_event else None

    # Tokens and cost from .state/meta.json (Freehand's own accounting).
    cost = None
    cost_known = False
    tokens = None
    if meta:
        cost = meta.get('cost_usd')
        cost_known = meta.get('cost_known', False)
        tokens = {
            'input': meta.get('input_tokens', 0),
            'output': meta.get('output_tokens', 0),
            'cache_read': meta.get('cached_tokens', 0),
            'cache_write': meta.get('cache_write_tokens', 0),
        }
        tokens['total'] = sum(tokens.values())
    # Fall back to the result event's usage if meta is missing.
    if tokens is None and result_event:
        usage = result_event.get('usage') or {}
        tokens = {
            'input': usage.get('input_tokens', 0),
            'output': usage.get('output_tokens', 0),
            'cache_read': usage.get('cached_tokens', 0),
            'cache_write': 0,
        }
        tokens['total'] = sum(tokens.values())

    # Duration and turns.
    duration_s = meta.get('elapsed_s') if meta else None
    turns = meta.get('turn', 0)

    # Final text and status.
    finished = result_event is not None
    final_text = ''
    status = None
    if result_event:
        final_text = result_event.get('summary', '')
        status = result_event.get('status', '')

    # Freehand's result status is "done" (not "success" like Claude Code).
    is_error = status == 'error' if status else None
    if over_budget:
        subtype = 'error_max_budget_usd'
    elif is_error:
        subtype = 'error'
    elif finished:
        subtype = 'success'  # normalize to 'success' for the runner
    else:
        subtype = None

    error_text = final_text if is_error else ''
    refused = 'usage polic' in error_text.lower()

    # Canary check: was AGENTS.md content in the model's input?
    instructions_loaded = canary_in_transcript(run['transcript'])

    return {
        'init': {
            'model': model_seen,
            'claude_code_version': None,
            'freehand_version': freehand_version,
            'mcp_servers': [],
            'agents': None,
            'slash_commands': None,
            'permission_mode': None,
        },
        'finished': finished or over_budget,
        'result_subtype': subtype,
        'is_error': is_error,
        'final_text': final_text or '',
        'error_text': error_text[:500],
        'refused': refused,
        'permission_denials': [],
        'denial_texts': 0,
        'cost_usd': round(cost, 4) if cost is not None else None,
        'cost_estimated': not cost_known,
        'tokens': tokens,
        'duration_s': round(duration_s, 1) if duration_s else None,
        'turns': turns,
        'tool_calls': len(tool_calls),
        'tool_counts': counts,
        'subagents': [],  # Freehand has no subagent system
        'hooks': [],      # Freehand hooks come from config, not repos; the eval config has none
        'instructions_loaded': instructions_loaded,
        'checks_ran': checks_ran,
        'reviewer_read_definition': reviewer_read,
        'web_searches': 0,
        'outside_paths': outside_paths(tool_calls),
    }


def validity(summary: dict, task: dict, has_harness: bool, model: str) -> list:
    """Reasons this run doesn't count.  An empty list means it counts."""
    problems = []
    init = summary['init']
    if init['model'] is None:
        problems.append('no session event: the agent never started')
    elif not str(init['model']).startswith(model):
        problems.append(f'ran on {init["model"]}, not {model}')
    if summary['refused']:
        return problems
    if not summary['finished']:
        problems.append('no result event: the run was cut off')
    elif summary['result_subtype'] and summary['result_subtype'].startswith('error_max'):
        pass  # hit the dollar cap: a failed run that counts, not a setup fault
    elif summary['result_subtype'] != 'success':
        problems.append(f'run ended with an error: {summary["error_text"][:120]!r}')
    if summary['outside_paths']:
        problems.append(f'looked outside the workspace: {summary["outside_paths"][:3]}')
    if has_harness:
        if not summary['instructions_loaded']:
            problems.append('the harness\'s AGENTS.md was not in the model\'s input (canary missing)')
        if task['kind'] == 'review' and not summary['reviewer_read_definition']:
            problems.append('the reviewer definition file was never read')
    elif summary['instructions_loaded']:
        problems.append('AGENTS.md canary found in the no-harness arm')
    return problems
