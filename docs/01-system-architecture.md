# 1. System Architecture

## High-Level Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        NUXT 3 FRONTEND                          │
│  Dashboard │ Campaign Builder │ Analytics │ Billing │ Accounts  │
└──────────┬──────────────────────────────────────────────────────┘
           │ Firebase SDK (Auth, Firestore, Storage)
           ▼
┌─────────────────────────────────────────────────────────────────┐
│                     FIREBASE PLATFORM                            │
│                                                                  │
│  ┌──────────┐  ┌──────────────┐  ┌───────────┐  ┌───────────┐  │
│  │ Firebase  │  │  Firestore   │  │  Cloud     │  │ Firebase  │  │
│  │ Auth      │  │  (Database)  │  │  Storage   │  │ Hosting   │  │
│  └──────────┘  └──────────────┘  └───────────┘  └───────────┘  │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              CLOUD FUNCTIONS (Node.js / TS)               │   │
│  │                                                           │   │
│  │  Auth Hooks │ Campaign Engine │ AI Pipeline │ Analytics   │   │
│  │  Stripe WHs │ Social Publish  │ Learning    │ Scheduler   │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐                             │
│  │ Cloud        │  │ Pub/Sub      │                             │
│  │ Scheduler    │  │ (async jobs) │                             │
│  └──────────────┘  └──────────────┘                             │
└─────────────────────────────────────────────────────────────────┘
           │                    │                    │
           ▼                    ▼                    ▼
┌──────────────┐  ┌──────────────────┐  ┌──────────────────────┐
│  Claude API  │  │  Image Gen API   │  │  Social Platform     │
│  (Anthropic) │  │  (Stability AI)  │  │  APIs (FB/X/LI)      │
└──────────────┘  └──────────────────┘  └──────────────────────┘
           │
           ▼
┌──────────────┐
│  Stripe API  │
│  (Payments)  │
└──────────────┘
```

## Request Flow Patterns

### Pattern 1: Direct Client → Firestore (reads)
User opens dashboard → Nuxt reads Firestore directly via SDK with real-time listeners.
No Cloud Function needed. Firestore rules enforce access.

### Pattern 2: Client → Cloud Function (writes requiring logic)
User creates campaign → Nuxt calls HTTPS callable function → function validates,
enriches, writes to Firestore, triggers Pub/Sub for AI generation.

### Pattern 3: Scheduled Autonomous Loop
Cloud Scheduler → triggers Pub/Sub topic → Cloud Function picks up active campaigns →
runs generation/publish/analytics cycle.

### Pattern 4: Event-Driven (Firestore triggers)
Post variant written to Firestore → `onDocumentCreated` trigger → schedules publishing
via Cloud Tasks with delay.

### Pattern 5: Webhook Ingest
Stripe webhook → HTTPS function → updates subscription in Firestore.

## Cloud Functions Organization

```
functions/
├── src/
│   ├── index.ts                    # Function exports
│   ├── config/
│   │   ├── firebase.ts             # Admin SDK init
│   │   ├── stripe.ts               # Stripe client
│   │   ├── claude.ts               # Anthropic client
│   │   └── constants.ts            # Tier limits, etc.
│   ├── auth/
│   │   ├── onCreate.ts             # Auth trigger: new user setup
│   │   └── onDelete.ts             # Cleanup on account deletion
│   ├── stripe/
│   │   ├── createCheckout.ts       # Callable: create checkout session
│   │   ├── createPortal.ts         # Callable: customer portal
│   │   └── webhook.ts              # HTTPS: Stripe webhook handler
│   ├── social/
│   │   ├── oauth.ts                # HTTPS: OAuth callback handlers
│   │   ├── publish.ts              # Publish post to platform
│   │   ├── facebook.ts             # FB Graph API wrapper
│   │   ├── twitter.ts              # X API v2 wrapper
│   │   └── linkedin.ts             # LinkedIn API wrapper
│   ├── campaigns/
│   │   ├── create.ts               # Callable: create campaign
│   │   ├── launch.ts               # Start campaign cycle
│   │   ├── pause.ts                # Pause campaign
│   │   └── lifecycle.ts            # State machine logic
│   ├── ai/
│   │   ├── generateVariants.ts     # Claude: generate post variants
│   │   ├── generateImages.ts       # Stability: generate images
│   │   ├── analyzePerformance.ts   # Claude: analyze metrics
│   │   ├── generateInsights.ts     # Claude: learning engine
│   │   └── prompts/
│   │       ├── postGeneration.ts   # Prompt templates for posts
│   │       ├── imagePrompts.ts     # Prompt templates for images
│   │       └── analysis.ts         # Prompt templates for analysis
│   ├── analytics/
│   │   ├── ingest.ts               # Pull metrics from social APIs
│   │   ├── aggregate.ts            # Aggregate raw → summary
│   │   └── scheduled.ts            # Cron: periodic metric pull
│   ├── loop/
│   │   ├── orchestrator.ts         # Main autonomous loop logic
│   │   ├── scheduler.ts            # Cloud Scheduler entry points
│   │   └── safeguards.ts           # Rate limits, spam checks
│   ├── middleware/
│   │   ├── auth.ts                 # Verify auth context
│   │   ├── rateLimit.ts            # Per-user rate limiting
│   │   └── tierCheck.ts            # Subscription tier validation
│   └── utils/
│       ├── encryption.ts           # Token encrypt/decrypt
│       ├── retry.ts                # Exponential backoff helper
│       └── validators.ts           # Zod schemas
├── package.json
├── tsconfig.json
└── .env
```

## Pub/Sub Topics

| Topic | Publisher | Subscriber | Purpose |
|-------|-----------|------------|---------|
| `campaign.generate` | Scheduler / Campaign create | `ai/generateVariants` | Trigger content generation |
| `campaign.publish` | Generation complete | `social/publish` | Publish posts to platforms |
| `analytics.ingest` | Scheduler (every 6h) | `analytics/ingest` | Pull metrics |
| `analytics.analyze` | Ingestion complete | `ai/analyzePerformance` | AI analysis of results |
| `campaign.iterate` | Analysis complete | `loop/orchestrator` | Next loop iteration |
| `image.generate` | Variant generation | `ai/generateImages` | Image generation |

## Cloud Scheduler Jobs

| Job | Schedule | Target Topic | Description |
|-----|----------|-------------|-------------|
| `loop-tick` | Every 4 hours | `campaign.iterate` | Main loop heartbeat |
| `analytics-pull` | Every 6 hours | `analytics.ingest` | Pull social metrics |
| `daily-summary` | 08:00 UTC daily | `analytics.analyze` | Daily performance digest |
| `token-refresh` | Every 30 min | `social.token-refresh` | Refresh expiring OAuth tokens |

## Environment Configuration

```bash
# .env (Cloud Functions)
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
ANTHROPIC_API_KEY=sk-ant-...
STABILITY_API_KEY=sk-...
TOKEN_ENCRYPTION_KEY=<32-byte-hex>

# Facebook
FB_APP_ID=...
FB_APP_SECRET=...

# X (Twitter)
X_CLIENT_ID=...
X_CLIENT_SECRET=...

# LinkedIn
LI_CLIENT_ID=...
LI_CLIENT_SECRET=...
```
