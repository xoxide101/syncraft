#!/usr/bin/env python3
"""Example tile data script. It prints one JSON object to stdout.

Run it, save the output, then load that JSON in the Tile templates dialog:
    python3 scripts/tile-data-example.py > tile-data.json
"""

import datetime
import json

payload = {
    "title": "Study snapshot",
    "updated": datetime.date.today().isoformat(),
    "items": [
        {"label": "Open tasks", "value": 4},
        {"label": "Flashcards due", "value": 12},
        {"label": "Focus minutes", "value": 55},
    ],
}
print(json.dumps(payload, indent=2))
