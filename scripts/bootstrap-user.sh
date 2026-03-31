#!/bin/bash
set -e

TOKEN=$(gcloud auth print-access-token)
UID_VAL="${FIREBASE_UID:?Set FIREBASE_UID}"
EMAIL_VAL="${USER_EMAIL:?Set USER_EMAIL}"
ORG_ID="org$(date +%s)"
NOW="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

echo "Creating org: $ORG_ID for UID: $UID_VAL"

# Create organization
curl -s -X PATCH \
  "https://firestore.googleapis.com/v1/projects/conmation/databases/(default)/documents/organizations/${ORG_ID}" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"fields":{"name":{"stringValue":"My Organization"},"ownerId":{"stringValue":"'"$UID_VAL"'"},"stripeCustomerId":{"nullValue":null},"tier":{"stringValue":"free"},"createdAt":{"timestampValue":"'"$NOW"'"},"settings":{"mapValue":{"fields":{"defaultTone":{"stringValue":"professional"},"defaultLanguage":{"stringValue":"en"},"autoPublish":{"booleanValue":false},"selfPromoEnabled":{"booleanValue":false}}}},"usage":{"mapValue":{"fields":{"postsThisMonth":{"integerValue":"0"},"aiCallsThisMonth":{"integerValue":"0"},"imagesThisMonth":{"integerValue":"0"}}}}}}' | python3 -c "import sys,json; d=json.load(sys.stdin); print('Org created:', d.get('name','ERROR'))"

# Create user profile
curl -s -X PATCH \
  "https://firestore.googleapis.com/v1/projects/conmation/databases/(default)/documents/users/${UID_VAL}" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"fields":{"email":{"stringValue":"'"$EMAIL_VAL"'"},"displayName":{"stringValue":""},"photoURL":{"nullValue":null},"orgId":{"stringValue":"'"$ORG_ID"'"},"role":{"stringValue":"owner"},"createdAt":{"timestampValue":"'"$NOW"'"},"lastLoginAt":{"timestampValue":"'"$NOW"'"},"onboardingComplete":{"booleanValue":false}}}' | python3 -c "import sys,json; d=json.load(sys.stdin); print('User created:', d.get('name','ERROR'))"

# Create subscription
curl -s -X PATCH \
  "https://firestore.googleapis.com/v1/projects/conmation/databases/(default)/documents/subscriptions/${ORG_ID}" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"fields":{"orgId":{"stringValue":"'"$ORG_ID"'"},"stripeCustomerId":{"stringValue":""},"stripeSubscriptionId":{"stringValue":""},"stripePriceId":{"stringValue":""},"status":{"stringValue":"active"},"tier":{"stringValue":"free"},"currentPeriodStart":{"timestampValue":"'"$NOW"'"},"currentPeriodEnd":{"nullValue":null},"cancelAtPeriodEnd":{"booleanValue":false},"createdAt":{"timestampValue":"'"$NOW"'"},"updatedAt":{"timestampValue":"'"$NOW"'"}}}' | python3 -c "import sys,json; d=json.load(sys.stdin); print('Subscription created:', d.get('name','ERROR'))"

echo "Done! Org ID: $ORG_ID"
