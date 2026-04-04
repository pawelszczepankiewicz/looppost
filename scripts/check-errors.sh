#!/usr/bin/env bash
# check-errors.sh — Query unchecked system_errors from Firestore
# Usage: ./scripts/check-errors.sh            (show unchecked errors)
#        ./scripts/check-errors.sh --mark-all  (show + mark all as checked)
set -euo pipefail

PROJECT="conmation"
MARK_ALL="${1:-}"

ACCESS_TOKEN=$(gcloud auth print-access-token 2>/dev/null || true)
if [ -z "$ACCESS_TOKEN" ]; then
  echo "ERROR: No gcloud access token. Run: gcloud auth login" >&2
  exit 1
fi

RESPONSE=$(curl -s -X POST \
  "https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:runQuery" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "structuredQuery": {
      "from": [{"collectionId": "system_errors"}],
      "orderBy": [{"field": {"fieldPath": "createdAt"}, "direction": "DESCENDING"}],
      "limit": 100
    }
  }')

# Write response to temp file so python can read it safely
TMPFILE=$(mktemp)
echo "$RESPONSE" > "$TMPFILE"

# Parse and display, outputting IDs to a second temp file
IDS_FILE=$(mktemp)

python3 - "$TMPFILE" "$IDS_FILE" <<'PYEOF'
import json, sys
from collections import defaultdict

with open(sys.argv[1]) as f:
    data = json.load(f)

new_errors = []
old_checked = 0

for item in data:
    doc = item.get("document", {})
    doc_id = doc.get("name", "").split("/")[-1]
    fields = doc.get("fields", {})
    fn = fields.get("functionName", {}).get("stringValue", "")
    msg = fields.get("message", {}).get("stringValue", "")[:160]
    sev = fields.get("severity", {}).get("stringValue", "")
    ts = fields.get("createdAt", {}).get("timestampValue", "")
    checked = fields.get("checked", {}).get("booleanValue", False) if "checked" in fields else None
    ctx = fields.get("context", {}).get("mapValue", {}).get("fields", {})
    ctx_str = ", ".join(f'{k}={v.get("stringValue","")}' for k, v in ctx.items())

    if checked:
        old_checked += 1
        continue
    new_errors.append({"id": doc_id, "ts": ts, "fn": fn, "msg": msg, "ctx": ctx_str, "sev": sev})

print(f"Total: {len(data)} | Checked: {old_checked} | NEW: {len(new_errors)}")

if not new_errors:
    print("All clear — no unchecked errors.")
    sys.exit(0)

print()
groups = defaultdict(list)
for e in new_errors:
    key = f'{e["fn"]}|{e["sev"]}|{e["msg"][:80]}'
    groups[key].append(e)

for key, errs in sorted(groups.items(), key=lambda x: -len(x[1])):
    fn, sev, msg_prefix = key.split("|", 2)
    print(f"[{len(errs)}x] {fn} ({sev})")
    print(f"  {msg_prefix}")
    if errs[0]["ctx"]:
        print(f'  ctx: {errs[0]["ctx"]}')
    print(f'  range: {errs[-1]["ts"]} .. {errs[0]["ts"]}')
    print(f'  IDs: {" ".join(e["id"] for e in errs)}')
    print()

with open(sys.argv[2], "w") as f:
    f.write("\n".join(e["id"] for e in new_errors))
PYEOF

# If --mark-all, mark all unchecked errors
if [[ "$MARK_ALL" == "--mark-all" ]] && [[ -s "$IDS_FILE" ]]; then
  echo "Marking all as checked..."
  OK=0
  TOTAL=0
  while IFS= read -r DOC_ID; do
    [ -z "$DOC_ID" ] && continue
    TOTAL=$((TOTAL+1))
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X PATCH \
      "https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/system_errors/${DOC_ID}?updateMask.fieldPaths=checked" \
      -H "Authorization: Bearer $ACCESS_TOKEN" \
      -H "Content-Type: application/json" \
      -d '{"fields":{"checked":{"booleanValue":true}}}')
    if [ "$HTTP_CODE" = "200" ]; then OK=$((OK+1)); fi
  done < "$IDS_FILE"
  echo "Done: $OK/$TOTAL marked as checked"
fi

rm -f "$TMPFILE" "$IDS_FILE"
