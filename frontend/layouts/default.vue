<script setup lang="ts">
import { useUiStore } from '~/stores/ui';

const uiStore = useUiStore();
</script>

<template>
  <div class="app-layout" :class="{ 'sidebar-collapsed': !uiStore.sidebarOpen }">
    <AppSidebar />
    <div class="app-layout__main">
      <AppHeader />
      <main class="app-layout__content">
        <slot />
      </main>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.app-layout {
  display: flex;
  min-height: 100vh;

  &__main {
    flex: 1;
    display: flex;
    flex-direction: column;
    margin-left: $sidebar-width;
    transition: margin-left $transition-base;
  }

  &.sidebar-collapsed &__main {
    margin-left: 0;
  }

  &__content {
    flex: 1;
    padding: $space-xl;
    padding-top: calc($header-height + $space-xl);
  }
}
</style>
