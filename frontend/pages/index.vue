<script setup lang="ts">
definePageMeta({ layout: "blank" });
</script>

<template>
  <div class="landing">
    <header class="landing__header">
      <div class="container">
        <div class="landing__nav">
          <img src="/lp-logo-760.png" alt="LoopPost" class="landing__logo" />
          <div class="landing__actions">
            <NuxtLink to="/login">Log in</NuxtLink>
            <NuxtLink to="/signup" class="landing__cta-btn"
              >Start Free</NuxtLink
            >
          </div>
        </div>
      </div>
    </header>

    <main class="landing__hero">
      <div class="container">
        <h1>AI-Powered Social Media<br />Marketing on Autopilot</h1>
        <p class="landing__subtitle">
          Generate, publish, measure, learn, adapt, repeat.<br />
          The self-optimizing campaign engine that gets smarter with every post.
        </p>
        <NuxtLink to="/signup" class="landing__hero-btn"
          >Start Free Trial</NuxtLink
        >
      </div>
    </main>

    <section class="landing__features">
      <div class="container grid-3">
        <div class="landing__feature">
          <h3>AI Content Generation</h3>
          <p>AI generates multiple post variants tailored to each platform.</p>
        </div>
        <div class="landing__feature">
          <h3>Autonomous Publishing</h3>
          <p>Auto-publish to Facebook, X, and LinkedIn on your schedule.</p>
        </div>
        <div class="landing__feature">
          <h3>Self-Optimizing Loop</h3>
          <p>
            Performance data feeds back into generation. Every iteration
            improves.
          </p>
        </div>
      </div>
    </section>

    <section class="landing__how">
      <div class="container">
        <h2 class="landing__section-title">How It Works</h2>
        <p class="landing__section-sub">Set it up once. Watch it get smarter every day.</p>

        <div class="landing__steps">
          <div class="landing__step">
            <span class="landing__step-num">01</span>
            <h3>Define Your Campaign</h3>
            <p>Set your goal, audience, tone, and platforms. Pick your schedule and let the AI know what success looks like.</p>
          </div>
          <div class="landing__step-arrow">&rarr;</div>
          <div class="landing__step">
            <span class="landing__step-num">02</span>
            <h3>AI Creates Content</h3>
            <p>Multiple post variants are generated for each platform, complete with images. Review them or turn on Auto-Pilot and skip straight to publishing.</p>
          </div>
          <div class="landing__step-arrow">&rarr;</div>
          <div class="landing__step">
            <span class="landing__step-num">03</span>
            <h3>Posts Go Live</h3>
            <p>Content is published to Facebook, X, and LinkedIn on your schedule. Rate limits are handled automatically so your accounts stay safe.</p>
          </div>
          <div class="landing__step-arrow">&rarr;</div>
          <div class="landing__step">
            <span class="landing__step-num">04</span>
            <h3>Measure &amp; Learn</h3>
            <p>Engagement, clicks, and reach are pulled automatically. The AI analyzes what worked, what didn't, and why.</p>
          </div>
          <div class="landing__step-arrow">&rarr;</div>
          <div class="landing__step">
            <span class="landing__step-num">05</span>
            <h3>Improve &amp; Repeat</h3>
            <p>Top-performing posts are mutated into better versions. Losing patterns are dropped. The loop runs forever, getting better with every cycle.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="landing__loop">
      <div class="container">
        <div class="landing__loop-box">
          <h2>The Closed Loop</h2>
          <div class="landing__loop-visual">
            <span class="landing__loop-node">Generate</span>
            <span class="landing__loop-connector">&rarr;</span>
            <span class="landing__loop-node">Publish</span>
            <span class="landing__loop-connector">&rarr;</span>
            <span class="landing__loop-node">Measure</span>
            <span class="landing__loop-connector">&rarr;</span>
            <span class="landing__loop-node">Learn</span>
            <span class="landing__loop-connector">&rarr;</span>
            <span class="landing__loop-node is-highlight">Adapt</span>
            <span class="landing__loop-connector">&rarr;</span>
            <span class="landing__loop-node">Repeat</span>
          </div>
          <p>Every cycle builds on the last. Winning patterns get reinforced. Underperformers get replaced. Your content strategy evolves on its own.</p>
        </div>
      </div>
    </section>

    <section class="landing__modes">
      <div class="container grid-2">
        <div class="landing__mode">
          <h3>Hands-On Mode</h3>
          <p>AI generates content, you approve before anything goes live. Full creative control with AI doing the heavy lifting.</p>
          <ul>
            <li>Review every post before publishing</li>
            <li>Edit AI-generated copy</li>
            <li>Approve or reject variants</li>
          </ul>
        </div>
        <div class="landing__mode is-highlight">
          <h3>Auto-Pilot Mode</h3>
          <p>Fully autonomous. AI generates, publishes, measures, learns, and improves without any manual steps.</p>
          <ul>
            <li>Zero daily maintenance</li>
            <li>AI makes all decisions</li>
            <li>Pause anytime with one click</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="landing__bottom-cta">
      <div class="container">
        <h2>Stop posting manually.<br />Start growing on autopilot.</h2>
        <NuxtLink to="/signup" class="landing__hero-btn">Start Free Trial</NuxtLink>
      </div>
    </section>

    <footer class="landing__footer">
      <div class="container landing__footer-inner">
        <span>&copy; 2026 LoopPost</span>
        <div class="landing__footer-links">
          <NuxtLink to="/privacy">Privacy</NuxtLink>
          <NuxtLink to="/terms">Terms</NuxtLink>
        </div>
      </div>
    </footer>
  </div>
</template>

<style lang="scss" scoped>
.landing {
  &__header {
    padding: $space-lg 0;
    background: $color-surface;
    border-bottom: $border-style-heavy;
  }

  &__nav {
    @include flex-between;
  }
  &__logo {
    height: 48px;
    width: auto;
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: $space-lg;
  }

  &__cta-btn {
    background: $color-primary;
    color: #000000;
    padding: $space-sm $space-lg;
    border: $border-style;
    border-radius: 0;
    font-weight: 700;
    text-transform: uppercase;
    text-decoration: none;
    box-shadow: $shadow-sm;
    &:hover {
      background: #000000;
      color: $color-primary;
      text-decoration: none;
    }
  }

  &__hero {
    text-align: center;
    padding: 6rem 0;
    background: $color-bg;

    h1 {
      font-size: clamp(1.75rem, 5vw + 0.5rem, 4rem);
      letter-spacing: 0.05em;
      margin-bottom: $space-lg;
    }

    @media (max-width: $bp-sm) {
      padding: 3rem 0;
    }
  }

  &__subtitle {
    font-size: $font-size-lg;
    color: $color-text;
    margin-bottom: $space-xl;
    line-height: 1.8;
    max-width: 600px;
    margin-left: auto;
    margin-right: auto;
  }

  &__hero-btn {
    display: inline-block;
    background: $color-primary;
    color: #000000;
    padding: $space-md $space-2xl;
    border: $border-style-heavy;
    border-radius: 0;
    font-size: $font-size-lg;
    font-weight: 700;
    text-transform: uppercase;
    text-decoration: none;
    box-shadow: $shadow-md;
    &:hover {
      background: #000000;
      color: $color-primary;
      text-decoration: none;
      transform: translate(-2px, -2px);
      box-shadow: $shadow-lg;
    }
  }

  &__features {
    padding: 4rem 0;
  }

  &__feature {
    @include card;
    padding: $space-xl;
    text-align: left;

    h3 {
      margin-bottom: $space-sm;
    }
    p {
      color: $color-text-secondary;
    }
  }

  // How It Works
  &__section-title {
    text-align: center;
    font-size: $font-size-3xl;
    margin-bottom: $space-sm;
  }

  &__section-sub {
    text-align: center;
    color: $color-text-secondary;
    font-size: $font-size-lg;
    margin-bottom: $space-2xl;
  }

  &__how {
    padding: 5rem 0;
    background: $color-bg-dark;
    color: $color-text-inverse;

    .landing__section-title {
      color: $color-primary;
    }
    .landing__section-sub {
      color: $color-text-muted;
    }
  }

  &__steps {
    display: flex;
    align-items: flex-start;
    gap: 0;

    @media (max-width: $bp-lg) {
      flex-direction: column;
      gap: $space-lg;
    }
  }

  &__step {
    flex: 1;
    padding: $space-lg;
    border: $border-style;
    border-color: #333333;
    background: #111111;

    h3 {
      margin-bottom: $space-sm;
      font-size: $font-size-base;
    }

    p {
      color: $color-text-muted;
      font-size: $font-size-sm;
      line-height: 1.7;
    }
  }

  &__step-num {
    display: inline-block;
    font-size: $font-size-3xl;
    font-weight: 700;
    color: $color-primary;
    margin-bottom: $space-sm;
    line-height: 1;
  }

  &__step-arrow {
    @include flex-center;
    font-size: $font-size-2xl;
    color: $color-primary;
    padding: 0 $space-sm;
    min-width: 40px;
    padding-top: $space-2xl;

    @media (max-width: $bp-lg) {
      transform: rotate(90deg);
      padding: 0;
    }
  }

  // Closed Loop
  &__loop {
    padding: 4rem 0;
    background: $color-bg;
  }

  &__loop-box {
    @include card;
    padding: $space-2xl;
    text-align: center;

    h2 {
      margin-bottom: $space-xl;
    }

    > p {
      color: $color-text-secondary;
      max-width: 600px;
      margin: $space-xl auto 0;
      line-height: 1.7;
    }
  }

  &__loop-visual {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: $space-sm;
    flex-wrap: wrap;
  }

  &__loop-node {
    @include brutalist-badge(#000000);
    color: $color-text-inverse;
    padding: $space-sm $space-lg;
    font-size: $font-size-sm;

    &.is-highlight {
      background: $color-primary;
      color: #000000;
    }
  }

  &__loop-connector {
    color: $color-primary;
    font-weight: 700;
    font-size: $font-size-lg;
  }

  // Modes
  &__modes {
    padding: 4rem 0;
  }

  &__mode {
    @include card;
    padding: $space-2xl;

    h3 {
      margin-bottom: $space-sm;
    }

    p {
      color: $color-text-secondary;
      margin-bottom: $space-lg;
      line-height: 1.7;
    }

    ul {
      list-style: none;
      padding: 0;
    }

    li {
      padding: $space-xs 0;
      font-size: $font-size-sm;
      color: $color-text;

      &::before {
        content: '//';
        color: $color-text-muted;
        margin-right: $space-sm;
        font-weight: 700;
      }
    }

    &.is-highlight {
      border-color: $color-primary;
      border-width: 3px;
      box-shadow: $shadow-lg;

      h3 {
        color: $color-primary;
      }

      li::before {
        color: $color-primary;
      }
    }
  }

  // Bottom CTA
  &__bottom-cta {
    padding: 5rem 0;
    background: $color-bg-dark;
    text-align: center;

    h2 {
      color: $color-text-inverse;
      font-size: $font-size-3xl;
      margin-bottom: $space-xl;
      line-height: 1.4;
    }
  }

  // Footer
  &__footer {
    padding: $space-lg 0;
    border-top: $border-style;
    background: $color-bg-dark;
  }

  &__footer-inner {
    @include flex-between;
    color: $color-text-muted;
    font-size: $font-size-sm;
  }

  &__footer-links {
    display: flex;
    gap: $space-lg;

    a {
      color: $color-text-muted;
      text-decoration: none;
      &:hover { color: $color-primary; }
    }
  }
}
</style>
