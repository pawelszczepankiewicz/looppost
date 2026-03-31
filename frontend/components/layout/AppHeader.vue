<script setup lang="ts">
import { useAuthStore } from "~/stores/auth";
import { useUiStore } from "~/stores/ui";
import { useAuth } from "~/composables/useAuth";

const authStore = useAuthStore();
const uiStore = useUiStore();
const { logout } = useAuth();
</script>

<template>
  <header class="header">
    <div class="header__left">
      <button class="header__menu-btn" @click="uiStore.toggleSidebar">
        &#9776;
      </button>
    </div>

    <div class="header__right">
      <span class="header__email">{{ authStore.userProfile?.email }}</span>
      <BaseButton variant="ghost" size="sm" @click="logout">
        Log out
      </BaseButton>
    </div>
  </header>
</template>

<style lang="scss" scoped>
.header {
  @include flex-between;
  position: fixed;
  top: 0;
  right: 0;
  left: $sidebar-width;
  height: $header-height;
  padding: 0 $space-xl;
  background: $color-surface;
  border-bottom: $border-style-heavy;
  z-index: 50;
  transition: left $transition-base;

  .sidebar-collapsed & {
    left: 0;
  }

  &__left {
    display: flex;
    align-items: center;
    gap: $space-md;
  }

  &__logo {
    display: flex;
    align-items: center;
    text-decoration: none;
    &:hover {
      background: none;
    }
  }

  &__menu-btn {
    background: none;
    border: $border-style;
    font-size: 1.25rem;
    line-height: 1;
    color: #000000;
    padding: $space-xs $space-sm;
    &:hover {
      background: #000000;
      color: #ffffff;
    }
  }

  &__right {
    display: flex;
    align-items: center;
    gap: $space-md;
  }
  &__email {
    font-size: $font-size-sm;
    color: $color-text;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }
}
</style>
