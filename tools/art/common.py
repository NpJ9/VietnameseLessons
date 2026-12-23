"""Shared bits for the paintings. Needs the claude-drawing skill (numpy + Pillow).
Set CLAUDE_DRAWING to its folder if it isn't in ~/.claude/skills/claude-drawing."""
import os, sys
from pathlib import Path

SKILL = Path(os.environ.get('CLAUDE_DRAWING', Path.home() / '.claude' / 'skills' / 'claude-drawing'))
for sub in ('lib', 'examples'):
    sys.path.insert(0, str(SKILL / sub))

W, H = 900, 1200  # every painting is a 3:4 portrait, subject near the middle so it survives cropping
