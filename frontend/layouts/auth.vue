<template>
  <div class="auth-layout">
    <div class="auth-layout__card">
      <div class="auth-layout__logo">
        <img src="/lp-logo-760.png" alt="LoopPost — AI Marketing Automation" class="auth-layout__logo-img" />
      </div>
      <slot />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.auth-layout {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $color-bg;
  padding: $space-lg;

  &__card {
    @include card;
    width: 100%;
    max-width: 420px;
    padding: $space-2xl;
  }

  &__logo {
    text-align: center;
    margin-bottom: $space-xl;
    padding-bottom: $space-lg;
    border-bottom: $border-style-heavy;
  }

  &__logo-img {
    max-width: 200px;
    height: auto;
    margin: 0 auto;
    display: block;
  }
}
</style>
