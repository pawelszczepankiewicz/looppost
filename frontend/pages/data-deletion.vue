<script setup lang="ts">
definePageMeta({ layout: 'blank' });

const route = useRoute();
const code = computed(() => route.query.code as string || '');
</script>

<template>
  <div class="legal">
    <header class="legal__header">
      <NuxtLink to="/">
        <img src="/lp-logo-760.png" alt="LoopPost" class="legal__logo" />
      </NuxtLink>
    </header>

    <main class="legal__content">
      <h1>Data Deletion Request</h1>

      <section v-if="code">
        <h2>Request Confirmed</h2>
        <p>Your data deletion request has been processed.</p>
        <p><strong>Confirmation code:</strong> {{ code }}</p>
        <p>The following data has been deleted from LoopPost:</p>
        <ul>
          <li>Facebook account connection and OAuth tokens</li>
          <li>Associated platform user ID and username</li>
        </ul>
        <p class="mt-md">Content that was already published to Facebook remains on the Facebook platform and is subject to Facebook's own data policies. You can delete published posts directly from Facebook.</p>
        <p class="mt-md">If you have any questions, contact us at <strong>contact@looppost.cloud</strong>.</p>
      </section>

      <section v-else>
        <h2>Data Deletion</h2>
        <p>If you connected your Facebook account to LoopPost and want your data deleted, you can:</p>
        <ul>
          <li><strong>Remove LoopPost from Facebook:</strong> Go to Facebook Settings → Apps and Websites → find LoopPost → Remove. This automatically triggers deletion of your Facebook data from our system.</li>
          <li><strong>Disconnect from LoopPost:</strong> Log in to LoopPost, go to Connected Accounts, and disconnect your Facebook account.</li>
          <li><strong>Delete your account:</strong> Contact us at <strong>contact@looppost.cloud</strong> to request full account deletion.</li>
        </ul>
        <p class="mt-md">When your Facebook data is deleted, we remove:</p>
        <ul>
          <li>Your Facebook OAuth tokens (encrypted access tokens)</li>
          <li>Your Facebook user ID and page information</li>
          <li>The connection between your LoopPost account and Facebook</li>
        </ul>
        <p class="mt-md">Campaign data, AI-generated content, and analytics are retained under your LoopPost account unless you request full account deletion.</p>
      </section>
    </main>

    <footer class="legal__footer">
      <p>&copy; 2026 LoopPost. All rights reserved.</p>
      <div>
        <NuxtLink to="/">Home</NuxtLink>
        <NuxtLink to="/privacy">Privacy Policy</NuxtLink>
      </div>
    </footer>
  </div>
</template>

<style lang="scss" scoped>
.legal {
  min-height: 100vh;
  display: flex;
  flex-direction: column;

  &__header {
    padding: $space-md $space-lg;
    border-bottom: $border-style-heavy;
  }

  &__logo {
    height: 40px;
    width: auto;
    display: block;
  }

  &__content {
    max-width: 800px;
    margin: 0 auto;
    padding: $space-xl $space-lg;
    flex: 1;

    h1 {
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: $space-md;
    }

    h2 {
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-top: $space-xl;
      margin-bottom: $space-md;
      padding-bottom: $space-xs;
      border-bottom: $border-style;
    }

    p, li {
      line-height: 1.7;
      color: $color-text-secondary;
    }

    ul {
      margin: $space-sm 0 $space-md $space-lg;
    }

    li {
      margin-bottom: $space-xs;
    }

    section {
      margin-bottom: $space-lg;
    }

    .mt-md {
      margin-top: 1rem;
    }
  }

  &__footer {
    border-top: $border-style-heavy;
    padding: $space-lg;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: $font-size-sm;
    text-transform: uppercase;
    letter-spacing: 0.05em;

    a {
      margin-left: $space-lg;
      color: $color-text-secondary;
      text-decoration: none;
      font-weight: 700;

      &:hover {
        color: $color-primary;
      }
    }
  }
}
</style>
