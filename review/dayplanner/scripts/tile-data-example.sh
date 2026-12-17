#!/usr/bin/env bash
# Example tile data script. It prints one JSON object to stdout.
# Run it, save the output, then load that JSON in the Tile templates dialog:
#   bash scripts/tile-data-example.sh > tile-data.json
set -euo pipefail

cat <<'JSON'
{
  "title": "Study snapshot",
  "updated": "today",
  "items": [
    { "label": "Open tasks", "value": 4 },
    { "label": "Flashcards due", "value": 12 },
    { "label": "Focus minutes", "value": 55 }
  ]
}
JSON
