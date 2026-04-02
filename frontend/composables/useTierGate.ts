import { useAuthStore } from '~/stores/auth';

export function useTierGate() {
  const authStore = useAuthStore();

  const isBusinessPlus = computed(() =>
    ['business', 'enterprise'].includes(authStore.tier)
  );

  return { isBusinessPlus };
}
