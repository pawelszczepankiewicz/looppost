import { getFunctions, httpsCallable } from 'firebase/functions';

export interface CampaignTemplate {
  id: string;
  name: string;
  goal: string;
  targetAudience: string;
  tone: string;
  topics: string[];
  callToAction: string;
  linkUrl: string | null;
  platforms: string[];
  postsPerDay: number;
  variantsPerIteration: number;
  language: string;
  imageDirection: string;
  knowledgeBaseUrls: string[];
  includeHashtags: boolean;
  recycleTopPosts: boolean;
  recycleCooldownDays: number;
  createdAt: any;
}

export function useTemplates() {
  const functions = getFunctions();
  const templates = ref<CampaignTemplate[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchTemplates() {
    loading.value = true;
    error.value = null;
    try {
      const fn = httpsCallable(functions, 'getTemplates');
      const result = await fn({});
      templates.value = (result.data as any).templates;
    } catch (err: any) {
      error.value = err.message;
    } finally {
      loading.value = false;
    }
  }

  async function saveAsTemplate(campaignId: string, name: string) {
    const fn = httpsCallable(functions, 'saveAsTemplate');
    const result = await fn({ campaignId, name });
    return result.data as { templateId: string };
  }

  async function removeTemplate(templateId: string) {
    const fn = httpsCallable(functions, 'deleteTemplate');
    await fn({ templateId });
    templates.value = templates.value.filter(t => t.id !== templateId);
  }

  return { templates, loading, error, fetchTemplates, saveAsTemplate, removeTemplate };
}
