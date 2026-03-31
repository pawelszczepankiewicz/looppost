<script setup lang="ts">
definePageMeta({ layout: 'blank' });
</script>

<template>
  <div class="legal">
    <header class="legal__header">
      <NuxtLink to="/">
        <img src="/lp-logo-760.png" alt="LoopPost" class="legal__logo" />
      </NuxtLink>
    </header>

    <main class="legal__content">
      <h1>Privacy Policy</h1>
      <p class="legal__updated">Last updated: March 24, 2026</p>

      <section>
        <h2>1. Introduction</h2>
        <p>LoopPost ("we," "our," or "us") operates the LoopPost platform at <strong>looppost.cloud</strong> (the "Service"). This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our Service.</p>
        <p>By using LoopPost, you agree to the collection and use of information in accordance with this policy.</p>
      </section>

      <section>
        <h2>2. Information We Collect</h2>

        <h3>2.1 Account Information</h3>
        <p>When you create an account, we collect:</p>
        <ul>
          <li>Email address</li>
          <li>Display name (optional)</li>
          <li>Password (stored securely by Firebase Authentication — we never have access to your plaintext password)</li>
        </ul>

        <h3>2.2 Social Media Account Data</h3>
        <p>When you connect social media accounts (Facebook, X/Twitter, LinkedIn), we collect:</p>
        <ul>
          <li>OAuth access tokens and refresh tokens (encrypted at rest using AES-256-GCM)</li>
          <li>Your social media user ID and username</li>
          <li>Page/profile information necessary to publish content on your behalf</li>
        </ul>
        <p>We do <strong>not</strong> access your private messages, friend lists, or personal social media content beyond what is required to publish posts and retrieve engagement metrics for posts created through LoopPost.</p>

        <h3>2.3 Campaign and Content Data</h3>
        <p>We store content you create or that our AI generates on your behalf, including:</p>
        <ul>
          <li>Campaign configurations (goals, audience descriptions, tone preferences)</li>
          <li>AI-generated text variants and images</li>
          <li>Scheduled and published post data</li>
          <li>Engagement metrics (impressions, likes, shares, comments, clicks) pulled from connected platforms</li>
        </ul>

        <h3>2.4 Payment Information</h3>
        <p>Payment processing is handled entirely by <strong>Stripe</strong>. We do not store your credit card number or full payment details. We retain only:</p>
        <ul>
          <li>Stripe customer ID</li>
          <li>Subscription status and plan tier</li>
          <li>Billing period dates</li>
        </ul>

        <h3>2.5 Usage Data</h3>
        <p>We automatically collect usage data including:</p>
        <ul>
          <li>Monthly post counts, AI call counts, and image generation counts (for tier enforcement)</li>
          <li>Feature usage patterns to improve the Service</li>
        </ul>
      </section>

      <section>
        <h2>3. How We Use Your Information</h2>
        <p>We use collected information to:</p>
        <ul>
          <li><strong>Provide the Service:</strong> Generate AI content, publish posts to your connected social media accounts, and collect performance analytics</li>
          <li><strong>Improve content quality:</strong> Analyze engagement metrics to optimize future AI-generated content through our autonomous learning loop</li>
          <li><strong>Manage your account:</strong> Authenticate you, enforce usage limits, and process payments</li>
          <li><strong>Communicate with you:</strong> Send service-related notifications (e.g., subscription changes, important updates)</li>
          <li><strong>Maintain security:</strong> Detect and prevent fraud, abuse, or unauthorized access</li>
        </ul>
      </section>

      <section>
        <h2>4. AI-Generated Content</h2>
        <p>LoopPost uses artificial intelligence (powered by Anthropic's Claude API and Google's Imagen) to generate text and image content. Key points:</p>
        <ul>
          <li>AI-generated content is created based on your campaign settings (goal, audience, tone) and historical performance data</li>
          <li>Your campaign data may be sent to third-party AI providers (Anthropic, Google) for content generation — these providers have their own privacy policies</li>
          <li>We do not use your content to train AI models — your data is used only for generating and optimizing your campaigns</li>
          <li>You retain ownership of all content generated through the Service</li>
        </ul>
      </section>

      <section>
        <h2>5. Data Sharing and Disclosure</h2>
        <p>We do <strong>not</strong> sell your personal information. We share data only with:</p>
        <ul>
          <li><strong>Social media platforms</strong> (Facebook, X/Twitter, LinkedIn) — to publish content and retrieve analytics on your behalf, using your authorized OAuth tokens</li>
          <li><strong>AI service providers</strong> (Anthropic, Google Cloud) — to generate content and images based on your campaign settings</li>
          <li><strong>Payment processor</strong> (Stripe) — to process subscription payments</li>
          <li><strong>Infrastructure provider</strong> (Google Cloud / Firebase) — to host and operate the Service</li>
          <li><strong>Law enforcement</strong> — if required by law, legal process, or to protect our rights and safety</li>
        </ul>
      </section>

      <section>
        <h2>6. Data Security</h2>
        <p>We implement industry-standard security measures:</p>
        <ul>
          <li>Social media OAuth tokens are encrypted at rest using AES-256-GCM encryption</li>
          <li>All data in transit is encrypted via HTTPS/TLS</li>
          <li>Firebase Authentication handles credential security</li>
          <li>Firestore security rules restrict data access to authorized users only</li>
          <li>Encrypted token fields are never exposed to client applications</li>
        </ul>
        <p>While we strive to protect your data, no method of electronic transmission or storage is 100% secure. We cannot guarantee absolute security.</p>
      </section>

      <section>
        <h2>7. Data Retention</h2>
        <ul>
          <li><strong>Account data:</strong> Retained as long as your account is active. Upon account deletion, we delete your user profile, organization data, and all associated campaigns, posts, and analytics</li>
          <li><strong>Social media tokens:</strong> Deleted immediately when you disconnect an account or delete your LoopPost account</li>
          <li><strong>Published content:</strong> Content published to social media platforms remains on those platforms and is subject to their retention policies</li>
          <li><strong>Payment records:</strong> Retained as required by financial regulations and Stripe's policies</li>
        </ul>
      </section>

      <section>
        <h2>8. Your Rights</h2>
        <p>You have the right to:</p>
        <ul>
          <li><strong>Access</strong> your personal data stored in the Service</li>
          <li><strong>Correct</strong> inaccurate data via your account settings</li>
          <li><strong>Delete</strong> your account and all associated data</li>
          <li><strong>Disconnect</strong> social media accounts at any time, which removes stored tokens</li>
          <li><strong>Export</strong> your campaign and analytics data</li>
          <li><strong>Withdraw consent</strong> by discontinuing use of the Service</li>
        </ul>
        <p>To exercise these rights, contact us at the email address listed below.</p>
      </section>

      <section>
        <h2>9. Cookies and Tracking</h2>
        <p>LoopPost uses only essential cookies and local storage for:</p>
        <ul>
          <li>Authentication session management (Firebase Auth tokens)</li>
          <li>User preferences</li>
        </ul>
        <p>We do <strong>not</strong> use third-party tracking cookies, advertising pixels, or analytics trackers.</p>
      </section>

      <section>
        <h2>10. Children's Privacy</h2>
        <p>LoopPost is not intended for use by individuals under the age of 16. We do not knowingly collect personal information from children. If you believe a child has provided us with personal data, please contact us and we will delete it promptly.</p>
      </section>

      <section>
        <h2>11. International Data Transfers</h2>
        <p>Your data may be processed in the United States and other countries where our service providers operate (Google Cloud, Anthropic, Stripe). By using the Service, you consent to the transfer of your information to these jurisdictions.</p>
      </section>

      <section>
        <h2>12. Changes to This Policy</h2>
        <p>We may update this Privacy Policy from time to time. We will notify you of material changes by posting the new policy on this page and updating the "Last updated" date. Continued use of the Service after changes constitutes acceptance of the revised policy.</p>
      </section>

      <section>
        <h2>13. Contact Us</h2>
        <p>If you have questions about this Privacy Policy or your data, contact us at:</p>
        <p><strong>Email:</strong> contact@looppost.cloud</p>
      </section>
    </main>

    <footer class="legal__footer">
      <p>&copy; 2026 LoopPost. All rights reserved.</p>
      <div>
        <NuxtLink to="/">Home</NuxtLink>
        <NuxtLink to="/terms">Terms of Service</NuxtLink>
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
      margin-bottom: $space-xs;
    }

    h2 {
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-top: $space-xl;
      margin-bottom: $space-md;
      padding-bottom: $space-xs;
      border-bottom: $border-style;
    }

    h3 {
      margin-top: $space-lg;
      margin-bottom: $space-sm;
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
  }

  &__updated {
    font-size: $font-size-sm;
    color: $color-text-muted;
    margin-bottom: $space-xl;
    text-transform: uppercase;
    letter-spacing: 0.05em;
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
