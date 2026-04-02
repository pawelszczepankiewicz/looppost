<script setup lang="ts">
import { useAuthStore } from '~/stores/auth';
import { useUiStore } from '~/stores/ui';

const authStore = useAuthStore();
const uiStore = useUiStore();
const route = useRoute();

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: 'grid' },
  { path: '/campaigns', label: 'Campaigns', icon: 'zap' },
  { path: '/calendar', label: 'Calendar', icon: 'calendar', pro: true },
  { path: '/templates', label: 'Templates', icon: 'copy', pro: true },
  { path: '/analytics', label: 'Analytics', icon: 'bar-chart' },
  { path: '/accounts', label: 'Accounts', icon: 'link' },
{ path: '/billing', label: 'Billing', icon: 'credit-card' },
  { path: '/settings', label: 'Settings', icon: 'settings' },
  { path: '/feedback', label: 'Feedback', icon: 'message-square' },
  { path: '/support', label: 'Support', icon: 'message-circle', pro: true },
];

function isActive(path: string) {
  return route.path === path || route.path.startsWith(path + '/');
}
</script>

<template>
  <aside class="sidebar" :class="{ 'is-open': uiStore.sidebarOpen }">
    <div class="sidebar__header">
      <NuxtLink to="/dashboard" class="sidebar__logo">
        <img src="/lp-logo-760.png" alt="LoopPost" class="sidebar__logo-img" />
      </NuxtLink>
    </div>

    <nav class="sidebar__nav">
      <NuxtLink
        v-for="item in navItems"
        :key="item.path"
        :to="item.path"
        class="sidebar__link"
        :class="{ 'is-active': isActive(item.path) }"
      >
        <span class="sidebar__label">{{ item.label }}</span>
        <span v-if="item.pro && !['business', 'enterprise'].includes(authStore.tier)" class="sidebar__pro">PRO</span>
      </NuxtLink>
    </nav>

    <div class="sidebar__footer">
      <div class="sidebar__tier">{{ authStore.tier.toUpperCase() }} Plan</div>
    </div>
  </aside>
</template>

<style lang="scss" scoped>
.sidebar {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  width: $sidebar-width;
  background: $color-surface;
  border-right: $border-style-heavy;
  display: flex;
  flex-direction: column;
  z-index: 100;
  transform: translateX(-100%);
  transition: transform $transition-base;

  &.is-open { transform: translateX(0); }

  &__header {
    padding: $space-lg;
    border-bottom: $border-style-heavy;
    text-align: center;
  }

  &__logo {
    display: inline-block;
    text-decoration: none;
    &:hover { background: none; }
  }

  &__logo-img {
    width: 100%;
    max-width: 160px;
    height: auto;
    display: block;
  }

  &__nav {
    flex: 1;
    padding: $space-md;
    display: flex;
    flex-direction: column;
    gap: 0;
  }

  &__link {
    display: flex;
    align-items: center;
    gap: $space-sm;
    padding: $space-sm $space-md;
    border-radius: 0;
    color: $color-text;
    text-decoration: none;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    font-size: $font-size-sm;
    font-weight: 700;
    border-bottom: 1px solid $color-border;
    transition: all $transition-fast;

    &:hover { background: #000000; color: #FFFFFF; }
    &.is-active { background: $color-primary; color: #000000; }
  }

  &__footer {
    padding: $space-lg;
    border-top: $border-style-heavy;
    text-align: center;
  }

  &__tier {
    @include brutalist-badge($color-accent-yellow);
    color: #000000;
  }

  &__pro {
    @include brutalist-badge($color-accent-yellow);
    color: #000000;
    font-size: 0.625rem;
    padding: 1px 4px;
    margin-left: auto;
  }
}
</style>
