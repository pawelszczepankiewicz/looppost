import { defineStore } from 'pinia';

export interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

export const useUiStore = defineStore('ui', () => {
  const sidebarOpen = ref(true);
  const toasts = ref<Toast[]>([]);

  function toggleSidebar() {
    sidebarOpen.value = !sidebarOpen.value;
  }

  function showToast(message: string, type: Toast['type'] = 'info') {
    const id = Math.random().toString(36).slice(2);
    toasts.value.push({ id, message, type });
    setTimeout(() => removeToast(id), 5000);
  }

  function removeToast(id: string) {
    toasts.value = toasts.value.filter(t => t.id !== id);
  }

  return { sidebarOpen, toasts, toggleSidebar, showToast, removeToast };
});
