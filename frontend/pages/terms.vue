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
      <h1>Terms of Service</h1>
      <p class="legal__updated">Last updated: March 25, 2026</p>

      <section>
        <h2>1. Agreement to Terms</h2>
        <p>By accessing or using the LoopPost platform at <strong>looppost.cloud</strong> (the "Service"), operated by LoopPost ("we," "our," or "us"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, you may not use the Service.</p>
        <p>These Terms apply to all users of the Service, including visitors, registered users, and paying subscribers.</p>
      </section>

      <section>
        <h2>2. Description of Service</h2>
        <p>LoopPost is an AI-powered social media marketing platform that:</p>
        <ul>
          <li>Generates text and image content using artificial intelligence</li>
          <li>Publishes content to your connected social media accounts (Facebook, X/Twitter, LinkedIn)</li>
          <li>Collects engagement analytics from published posts</li>
          <li>Optimizes future content based on performance data through an autonomous learning loop</li>
        </ul>
        <p>The Service requires you to connect your own social media accounts and authorize LoopPost to post on your behalf.</p>
      </section>

      <section>
        <h2>3. Account Registration</h2>
        <h3>3.1 Eligibility</h3>
        <p>You must be at least 16 years of age to use the Service. By registering, you represent that you meet this requirement.</p>

        <h3>3.2 Account Security</h3>
        <p>You are responsible for:</p>
        <ul>
          <li>Maintaining the confidentiality of your account credentials</li>
          <li>All activities that occur under your account</li>
          <li>Notifying us immediately of any unauthorized access or security breach</li>
        </ul>
        <p>We reserve the right to suspend or terminate accounts that violate these Terms.</p>

        <h3>3.3 Organization Accounts</h3>
        <p>If you create an organization account, you represent that you have authority to bind that organization to these Terms. The organization owner is responsible for managing team members and their access.</p>
      </section>

      <section>
        <h2>4. Subscription Plans and Payment</h2>
        <h3>4.1 Plans</h3>
        <p>LoopPost offers three subscription tiers: <strong>Free</strong>, <strong>Business</strong>, and <strong>Enterprise</strong>. Each tier has specific usage limits for posts, AI calls, image generation, connected accounts, and active campaigns.</p>

        <h3>4.2 Billing</h3>
        <ul>
          <li>Paid subscriptions are billed monthly through <strong>Stripe</strong></li>
          <li>You authorize us to charge your payment method on a recurring basis</li>
          <li>Prices are subject to change with 30 days' notice</li>
          <li>All fees are exclusive of applicable taxes</li>
        </ul>

        <h3>4.3 Cancellation and Refunds</h3>
        <ul>
          <li>You may cancel your subscription at any time from your account settings</li>
          <li>Cancellation takes effect at the end of the current billing period</li>
          <li>No refunds are issued for partial billing periods</li>
          <li>Upon cancellation, your account reverts to the Free tier and usage limits apply accordingly</li>
        </ul>

        <h3>4.4 Usage Limits</h3>
        <p>Each tier enforces monthly usage limits. If you exceed your plan's limits, additional actions will be blocked until the next billing cycle or until you upgrade your plan. Usage counters reset monthly.</p>
      </section>

      <section>
        <h2>5. Social Media Accounts</h2>
        <h3>5.1 Authorization</h3>
        <p>By connecting your social media accounts, you:</p>
        <ul>
          <li>Authorize LoopPost to publish content to those accounts on your behalf</li>
          <li>Authorize LoopPost to retrieve engagement metrics from published posts</li>
          <li>Confirm that you have the authority to connect and manage those accounts</li>
        </ul>

        <h3>5.2 Platform Compliance</h3>
        <p>You are responsible for ensuring that content published through LoopPost complies with the terms of service and community guidelines of each connected social media platform (Facebook, X/Twitter, LinkedIn).</p>

        <h3>5.3 Disconnection</h3>
        <p>You may disconnect any social media account at any time. Upon disconnection, LoopPost will delete stored OAuth tokens for that account. Content already published to the platform will remain on that platform.</p>
      </section>

      <section>
        <h2>6. AI-Generated Content</h2>
        <h3>6.1 Nature of AI Content</h3>
        <p>Content generated by LoopPost's AI is created using third-party artificial intelligence services (Anthropic's Claude API for text, Google's Imagen for images). You acknowledge that:</p>
        <ul>
          <li>AI-generated content may not always be accurate, appropriate, or suitable for your purposes</li>
          <li>You are responsible for reviewing and approving content before it is published</li>
          <li>AI outputs may occasionally contain errors, biases, or unintended content</li>
        </ul>

        <h3>6.2 Auto-Publishing</h3>
        <p>If you enable auto-publishing, content will be posted to your social media accounts without manual review. You accept full responsibility for any auto-published content.</p>

        <h3>6.3 Content Ownership</h3>
        <p>You retain ownership of all content generated through the Service. LoopPost does not claim intellectual property rights over AI-generated content created for your campaigns. However, you grant LoopPost a limited license to store, process, and transmit this content as necessary to provide the Service.</p>
      </section>

      <section>
        <h2>7. Acceptable Use</h2>
        <p>You agree <strong>not</strong> to use the Service to:</p>
        <ul>
          <li>Generate or publish content that is illegal, defamatory, obscene, threatening, or harassing</li>
          <li>Violate the intellectual property rights of third parties</li>
          <li>Distribute spam, malware, or misleading content</li>
          <li>Impersonate any person or entity</li>
          <li>Manipulate or artificially inflate engagement metrics</li>
          <li>Circumvent usage limits or access controls</li>
          <li>Use automated means to access the Service beyond its intended API (scraping, bot access)</li>
          <li>Resell or redistribute the Service without authorization</li>
        </ul>
        <p>We reserve the right to suspend or terminate accounts that violate this policy, without prior notice or refund.</p>
      </section>

      <section>
        <h2>8. Intellectual Property</h2>
        <h3>8.1 Our Property</h3>
        <p>The Service, including its design, code, features, documentation, and branding, is the property of LoopPost and is protected by intellectual property laws. You may not copy, modify, distribute, or reverse-engineer any part of the Service.</p>

        <h3>8.2 Your Content</h3>
        <p>You retain all rights to content you provide (campaign settings, uploaded images, etc.) and content generated for you through the Service. By using the Service, you grant us a limited, non-exclusive license to process this content solely to provide and improve the Service.</p>

        <h3>8.3 Feedback</h3>
        <p>Any feedback, suggestions, or ideas you provide about the Service may be used by us without obligation or compensation to you.</p>
      </section>

      <section>
        <h2>9. Third-Party Services</h2>
        <p>The Service integrates with third-party services including:</p>
        <ul>
          <li><strong>Social media platforms</strong> (Facebook/Meta, X/Twitter, LinkedIn) — governed by their respective terms of service</li>
          <li><strong>Anthropic</strong> (Claude API) — for AI text generation</li>
          <li><strong>Google Cloud</strong> (Imagen, Firebase) — for AI image generation and infrastructure</li>
          <li><strong>Stripe</strong> — for payment processing</li>
        </ul>
        <p>We are not responsible for the availability, accuracy, or policies of these third-party services. Changes to their APIs or terms may affect the Service's functionality.</p>
      </section>

      <section>
        <h2>10. Limitation of Liability</h2>
        <p>To the maximum extent permitted by law:</p>
        <ul>
          <li>The Service is provided <strong>"as is"</strong> and <strong>"as available"</strong> without warranties of any kind, whether express or implied</li>
          <li>We do not warrant that the Service will be uninterrupted, error-free, or secure</li>
          <li>We are not liable for any loss of data, revenue, or business opportunities arising from the use or inability to use the Service</li>
          <li>We are not responsible for the performance or engagement of content published through the Service</li>
          <li>Our total liability shall not exceed the amount you paid for the Service in the 12 months preceding the claim</li>
        </ul>
      </section>

      <section>
        <h2>11. Indemnification</h2>
        <p>You agree to indemnify and hold harmless LoopPost, its officers, directors, employees, and agents from any claims, damages, losses, or expenses (including legal fees) arising from:</p>
        <ul>
          <li>Your use of the Service</li>
          <li>Content published through your connected social media accounts</li>
          <li>Your violation of these Terms</li>
          <li>Your violation of any third-party rights</li>
        </ul>
      </section>

      <section>
        <h2>12. Account Termination</h2>
        <h3>12.1 By You</h3>
        <p>You may delete your account at any time. Upon deletion, we will remove your user profile, organization data, campaigns, posts, analytics, and stored social media tokens. Content already published to social media platforms will not be removed.</p>

        <h3>12.2 By Us</h3>
        <p>We may suspend or terminate your account if you:</p>
        <ul>
          <li>Violate these Terms or the Acceptable Use policy</li>
          <li>Fail to pay subscription fees when due</li>
          <li>Engage in fraudulent or abusive behavior</li>
        </ul>
        <p>We will make reasonable efforts to notify you before termination, except in cases of severe or repeated violations.</p>
      </section>

      <section>
        <h2>13. Service Modifications</h2>
        <p>We reserve the right to modify, suspend, or discontinue any part of the Service at any time. We will provide reasonable notice for material changes. Continued use of the Service after modifications constitutes acceptance of the updated Service.</p>
      </section>

      <section>
        <h2>14. Governing Law and Disputes</h2>
        <p>These Terms are governed by and construed in accordance with applicable law. Any disputes arising from these Terms or the Service shall be resolved through good-faith negotiation first. If negotiation fails, disputes shall be submitted to binding arbitration.</p>
      </section>

      <section>
        <h2>15. Changes to These Terms</h2>
        <p>We may update these Terms from time to time. We will notify you of material changes by posting the revised Terms on this page and updating the "Last updated" date. Your continued use of the Service after changes take effect constitutes acceptance of the revised Terms.</p>
      </section>

      <section>
        <h2>16. Severability</h2>
        <p>If any provision of these Terms is found to be unenforceable, the remaining provisions will continue in full force and effect.</p>
      </section>

      <section>
        <h2>17. Contact Us</h2>
        <p>If you have questions about these Terms, contact us at:</p>
        <p><strong>Email:</strong> contact@looppost.cloud</p>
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
