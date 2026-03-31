import { getFunctions, httpsCallable } from 'firebase/functions';

export function useStripe() {
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function startCheckout(priceId: string) {
    loading.value = true;
    error.value = null;
    try {
      const functions = getFunctions();
      const fn = httpsCallable(functions, 'createCheckoutSession');
      const result = await fn({ priceId });
      const { url } = result.data as { sessionId: string; url: string };
      if (url) window.location.href = url;
    } catch (err: any) {
      error.value = err.message;
    } finally {
      loading.value = false;
    }
  }

  async function openPortal() {
    loading.value = true;
    error.value = null;
    try {
      const functions = getFunctions();
      const fn = httpsCallable(functions, 'createPortalSession');
      const result = await fn({});
      const { url } = result.data as { url: string };
      if (url) window.location.href = url;
    } catch (err: any) {
      error.value = err.message;
    } finally {
      loading.value = false;
    }
  }

  return { startCheckout, openPortal, loading, error };
}
