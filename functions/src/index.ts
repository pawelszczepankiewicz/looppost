// Initialize Firebase Admin
import './config/firebase';

// ─── Auth Hooks ───
export { onUserCreated } from './auth/onCreate';
export { onUserDeleted } from './auth/onDelete';

// ─── Stripe ───
export { createCheckoutSession } from './stripe/createCheckout';
export { createPortalSession } from './stripe/createPortal';
export { stripeWebhook } from './stripe/webhook';

// ─── Social OAuth ───
export {
  facebookOAuthStart,
  facebookOAuthCallback,
  twitterOAuthStart,
  twitterOAuthCallback,
  linkedinOAuthStart,
  linkedinOAuthCallback,
} from './social/oauth';

// ─── Social Data Deletion (Facebook requirement) ───
export { facebookDataDeletion } from './social/dataDeletion';

// ─── Social Publishing (Pub/Sub) ───
export { publishPosts } from './social/publish';

// ─── Campaign Management (Callable) ───
export { createCampaign } from './campaigns/create';
export { launchCampaign } from './campaigns/launch';
export { pauseCampaign } from './campaigns/pause';
export { deleteCampaign } from './campaigns/delete';
export { cloneCampaign } from './campaigns/clone';
export { updateVariant } from './campaigns/updateVariant';
export { renameCampaign } from './campaigns/rename';
export { updateCampaign } from './campaigns/update';
export { markPostDeleted } from './campaigns/markPostDeleted';
export { fixVariantStatuses } from './campaigns/fixVariantStatuses';
export { updateCampaignStatus } from './campaigns/lifecycle';
export { bootstrapSelfPromotion } from './campaigns/selfPromo';

// ─── AI Pipeline (Pub/Sub) ───
export { generateVariants } from './ai/generateVariants';
export { generateImages } from './ai/generateImages';
export { analyzePerformance } from './ai/analyzePerformance';

// ─── AI Insights (Callable) ───
export { getCampaignInsights } from './ai/generateInsights';

// ─── Campaign Templates (Callable) ───
export { saveAsTemplate, getTemplates, deleteTemplate } from './campaigns/templates';

// ─── Analytics ───
export { ingestAnalytics } from './analytics/ingest';
export { getAggregatedAnalytics } from './analytics/aggregate';
export { scheduledAnalyticsPull } from './analytics/scheduled';
export { getBestTimesToPost } from './analytics/bestTimes';
export { getPerformanceBenchmarks } from './analytics/benchmarks';

// ─── Feedback ───
export { submitFeedback } from './feedback/submit';

// ─── Account Management ───
export { purgeAccount } from './account/purgeAccount';

// ─── Autonomous Loop ───
export { loopOrchestrator } from './loop/orchestrator';
export { loopTick, monthlyUsageReset, tokenRefresh } from './loop/scheduler';
