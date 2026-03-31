# LoopPost

AI-powered social media marketing platform with a self-optimizing closed loop: **Generate → Publish → Measure → Learn → Adapt → Repeat**.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Nuxt 3, Pinia, SCSS, Chart.js |
| Backend | Firebase (Auth, Firestore, Cloud Functions, Storage, Pub/Sub, Cloud Scheduler) |
| AI | Claude API (content generation & analysis), Google Vertex AI Imagen (images) |
| Payments | Stripe (Free / Business / Enterprise tiers) |
| Platforms | Facebook, X (Twitter), LinkedIn |

## Project Structure

```
├── frontend/          # Nuxt 3 SPA
├── functions/         # Firebase Cloud Functions (TypeScript)
├── scripts/           # Bootstrap, deploy, and Pub/Sub setup scripts
├── docs/              # Architecture documentation
├── firebase.json      # Firebase project config & emulators
├── firestore.rules    # Firestore security rules
└── storage.rules      # Cloud Storage security rules
```

## Prerequisites

- Node.js 20
- Firebase CLI (`npm i -g firebase-tools`)
- A Firebase project with Auth, Firestore, Storage, and Pub/Sub enabled
- API keys for Stripe, Anthropic (Claude), Facebook, X, and LinkedIn

## Setup

### 1. Clone and install dependencies

```bash
git clone <repo-url> && cd content-automation
npm install --prefix frontend
npm install --prefix functions
```

### 2. Configure environment variables

```bash
# Frontend
cp .env.example frontend/.env
# Fill in Firebase and Stripe publishable key values

# Functions
cp functions/.env.example functions/.env
# Fill in Stripe, Anthropic, social OAuth, and encryption key values
```

### 3. Set up Pub/Sub topics

```bash
./scripts/setup-pubsub.sh
```

### 4. Start Firebase emulators + Nuxt dev server

```bash
# Terminal 1 — emulators (Auth, Firestore, Functions, Storage, Pub/Sub)
firebase emulators:start

# Terminal 2 — frontend
npm run dev --prefix frontend
```

- Frontend: http://localhost:3000
- Emulator UI: http://localhost:4000

## Deployment

```bash
# Build and deploy everything (functions, hosting, rules)
./scripts/deploy.sh

# Or deploy individually
firebase deploy --only functions
firebase deploy --only hosting
firebase deploy --only firestore:rules
```

## Architecture Docs

Detailed documentation lives in `docs/`:

1. **System Architecture** — overview, request flow patterns, function organization
2. **Firestore Data Model** — collections, TypeScript interfaces, security rules
3. **Cloud Functions & Integrations** — auth hooks, Stripe webhooks, social OAuth, publishing, rate limiting
4. **AI Pipelines & Autonomous Loop** — content generation, image generation, analytics, learning, mutation
5. **Frontend, Scalability & MVP** — Nuxt structure, pages, stores, composables, MVP plan

## License

Proprietary. All rights reserved.
