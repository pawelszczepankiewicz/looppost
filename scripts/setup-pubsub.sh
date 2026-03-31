#!/bin/bash
# Create Pub/Sub topics required by LoopPost Cloud Functions
set -e

PROJECT_ID=${1:-conmation}

echo "Creating Pub/Sub topics for project: $PROJECT_ID"

TOPICS=(
  "campaign.generate"
  "campaign.publish"
  "campaign.iterate"
  "image.generate"
  "analytics.analyze"
)

for topic in "${TOPICS[@]}"; do
  echo "  Creating topic: $topic"
  gcloud pubsub topics create "$topic" --project="$PROJECT_ID" 2>/dev/null && echo "    ✓ Created" || echo "    ✓ Already exists"
done

echo ""
echo "All Pub/Sub topics ready."
