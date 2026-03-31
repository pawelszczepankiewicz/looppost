#!/bin/bash
# Deploy LoopPost to Firebase
set -e

PROJECT_ID=${1:-conmation}

echo "=== LoopPost Deployment ==="
echo "Project: $PROJECT_ID"
echo ""

# 1. Deploy Firestore rules + indexes
echo "→ Deploying Firestore rules & indexes..."
firebase deploy --only firestore --project "$PROJECT_ID"

# 2. Deploy Storage rules
echo ""
echo "→ Deploying Storage rules..."
firebase deploy --only storage --project "$PROJECT_ID"

# 3. Deploy Cloud Functions
echo ""
echo "→ Building & deploying Cloud Functions..."
firebase deploy --only functions --project "$PROJECT_ID"

# 4. Setup Pub/Sub topics
echo ""
echo "→ Setting up Pub/Sub topics..."
bash "$(dirname "$0")/setup-pubsub.sh" "$PROJECT_ID"

echo ""
echo "=== Deployment complete ==="
echo ""
echo "Next steps:"
echo "  1. Set up Stripe webhook: stripe listen --forward-to https://us-central1-$PROJECT_ID.cloudfunctions.net/stripeWebhook"
echo "  2. Connect social accounts at your app URL"
echo "  3. Create your first campaign!"
