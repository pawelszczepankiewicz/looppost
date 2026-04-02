<script setup lang="ts">
const props = defineProps<{
  postsByDate: Map<string, any[]>;
}>();

const currentDate = ref(new Date());
const selectedDay = ref<string | null>(null);

const year = computed(() => currentDate.value.getFullYear());
const month = computed(() => currentDate.value.getMonth());

const monthLabel = computed(() =>
  currentDate.value.toLocaleString('default', { month: 'long', year: 'numeric' })
);

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const cells = computed(() => {
  const first = new Date(year.value, month.value, 1);
  const last = new Date(year.value, month.value + 1, 0);

  let startDay = first.getDay() - 1;
  if (startDay < 0) startDay = 6;

  const result: Array<{ date: number | null; key: string; posts: any[] }> = [];

  for (let i = 0; i < startDay; i++) {
    result.push({ date: null, key: `empty-${i}`, posts: [] });
  }

  for (let d = 1; d <= last.getDate(); d++) {
    const dateKey = `${year.value}-${String(month.value + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    result.push({
      date: d,
      key: dateKey,
      posts: props.postsByDate.get(dateKey) || [],
    });
  }

  while (result.length % 7 !== 0) {
    result.push({ date: null, key: `pad-${result.length}`, posts: [] });
  }

  return result;
});

const today = computed(() => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
});

const selectedDayLabel = computed(() => {
  if (!selectedDay.value) return '';
  const d = new Date(selectedDay.value + 'T12:00:00');
  return d.toLocaleDateString('default', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
});

const selectedDayPosts = computed(() => {
  if (!selectedDay.value) return [];
  const posts = props.postsByDate.get(selectedDay.value) || [];
  return [...posts].sort((a, b) => {
    const timeA = a.publishedAt?.seconds || a.scheduledFor?.seconds || a.createdAt?.seconds || 0;
    const timeB = b.publishedAt?.seconds || b.scheduledFor?.seconds || b.createdAt?.seconds || 0;
    return timeA - timeB;
  });
});

function selectDay(cell: { date: number | null; key: string; posts: any[] }) {
  if (cell.date === null) return;
  selectedDay.value = selectedDay.value === cell.key ? null : cell.key;
}

function formatTime(post: any): string {
  const ts = post.publishedAt || post.scheduledFor || post.createdAt;
  if (!ts?.seconds) return '—';
  const d = new Date(ts.seconds * 1000);
  return d.toLocaleTimeString('default', { hour: '2-digit', minute: '2-digit' });
}

function prevMonth() {
  selectedDay.value = null;
  currentDate.value = new Date(year.value, month.value - 1, 1);
}

function nextMonth() {
  selectedDay.value = null;
  currentDate.value = new Date(year.value, month.value + 1, 1);
}

function goToday() {
  selectedDay.value = null;
  currentDate.value = new Date();
}
</script>

<template>
  <div class="calendar">
    <div class="calendar__header">
      <BaseButton size="sm" variant="secondary" @click="prevMonth">&larr;</BaseButton>
      <h2 class="calendar__month">{{ monthLabel }}</h2>
      <BaseButton size="sm" variant="secondary" @click="goToday">Today</BaseButton>
      <BaseButton size="sm" variant="secondary" @click="nextMonth">&rarr;</BaseButton>
    </div>

    <div class="calendar__grid">
      <div v-for="day in days" :key="day" class="calendar__day-label">{{ day }}</div>
      <div
        v-for="cell in cells"
        :key="cell.key"
        class="calendar__cell"
        :class="{
          'is-today': cell.key === today,
          'is-empty': cell.date === null,
          'is-selected': cell.key === selectedDay,
          'has-posts': cell.posts.length > 0 && cell.date !== null,
        }"
        @click="selectDay(cell)"
      >
        <span v-if="cell.date" class="calendar__date">{{ cell.date }}</span>
        <div v-if="cell.posts.length > 0" class="calendar__posts">
          <CalendarPostCard
            v-for="(post, idx) in cell.posts.slice(0, 3)"
            :key="idx"
            :post="post"
          />
          <span v-if="cell.posts.length > 3" class="calendar__more">
            +{{ cell.posts.length - 3 }} more
          </span>
        </div>
      </div>
    </div>

    <!-- Day Detail Panel -->
    <div v-if="selectedDay" class="day-detail">
      <div class="day-detail__header">
        <h3>{{ selectedDayLabel }}</h3>
        <span class="day-detail__count">{{ selectedDayPosts.length }} post{{ selectedDayPosts.length !== 1 ? 's' : '' }}</span>
        <button class="day-detail__close" @click="selectedDay = null">&times;</button>
      </div>

      <div v-if="selectedDayPosts.length === 0" class="day-detail__empty text-muted">
        No posts scheduled for this day.
      </div>

      <div v-else class="day-detail__list">
        <div v-for="post in selectedDayPosts" :key="post.id" class="day-detail__post" :class="{ 'is-projected': post.isProjected }">
          <div class="day-detail__time">{{ formatTime(post) }}</div>
          <div class="day-detail__body">
            <div class="day-detail__meta">
              <PlatformIcon :platform="post.platform" :size="16" />
              <span class="day-detail__campaign">{{ post.campaignName }}</span>
              <span v-if="post.isProjected" class="day-detail__planned-badge">Planned</span>
              <span class="day-detail__status" :class="`is-${post.status}`">{{ post.isProjected ? 'planned' : post.status.replace('_', ' ') }}</span>
            </div>
            <p v-if="!post.isProjected" class="day-detail__text">{{ post.textContent }}</p>
            <p v-else class="day-detail__text text-muted">AI will generate content for this slot automatically.</p>
            <a
              v-if="post.publishedUrl"
              :href="post.publishedUrl"
              target="_blank"
              class="day-detail__link"
            >View on {{ post.platform }} &rarr;</a>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.calendar {
  &__header {
    display: flex;
    align-items: center;
    gap: $space-md;
    margin-bottom: $space-lg;
  }

  &__month {
    @include heading-style;
    font-size: $font-size-lg;
    flex: 1;
    text-align: center;
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    border: $border-style;
  }

  &__day-label {
    padding: $space-sm;
    text-align: center;
    font-weight: 700;
    font-size: $font-size-xs;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    background: #000000;
    color: #FFFFFF;
    border-bottom: $border-style;
    border-right: 1px solid $color-border;
  }

  &__cell {
    min-height: 100px;
    padding: $space-xs;
    border-bottom: 1px solid $color-border-light;
    border-right: 1px solid $color-border-light;
    background: $color-surface;
    vertical-align: top;
    cursor: pointer;
    transition: background $transition-fast;

    &:hover:not(.is-empty) {
      background: $color-surface-hover;
    }

    &.is-today {
      background: rgba($color-primary, 0.08);
      border-color: $color-primary;
    }

    &.is-selected {
      background: rgba($color-primary, 0.15);
      border: 2px solid $color-primary;
    }

    &.is-empty {
      background: $color-bg;
      cursor: default;
    }

    &.has-posts {
      cursor: pointer;
    }
  }

  &__date {
    font-size: $font-size-xs;
    font-weight: 700;
    color: $color-text-muted;
    display: block;
    margin-bottom: $space-xs;
  }

  &__posts {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__more {
    font-size: 0.625rem;
    color: $color-text-muted;
    font-weight: 700;
    padding: 2px $space-xs;
  }
}

.day-detail {
  margin-top: $space-lg;
  border: $border-style-heavy;
  background: $color-surface;
  box-shadow: $shadow-lg;

  &__header {
    display: flex;
    align-items: center;
    gap: $space-md;
    padding: $space-md $space-lg;
    border-bottom: $border-style;
    background: #000000;
    color: #FFFFFF;

    h3 {
      @include heading-style;
      font-size: $font-size-base;
      color: #FFFFFF;
      flex: 1;
    }
  }

  &__count {
    font-size: $font-size-xs;
    font-weight: 700;
    @include brutalist-badge($color-primary);
    color: #000000;
  }

  &__close {
    background: none;
    border: none;
    color: #FFFFFF;
    font-size: $font-size-xl;
    cursor: pointer;
    font-family: $font-family;
    padding: 0 $space-xs;
    line-height: 1;

    &:hover { color: $color-primary; }
  }

  &__empty {
    padding: $space-xl;
    text-align: center;
    font-size: $font-size-sm;
  }

  &__list {
    display: flex;
    flex-direction: column;
  }

  &__post {
    display: flex;
    gap: $space-lg;
    padding: $space-md $space-lg;
    border-bottom: 1px solid $color-border-light;

    &:last-child { border-bottom: none; }

    &:hover { background: $color-surface-hover; }

    &.is-projected {
      border-left: 3px dashed $color-border;
      opacity: 0.75;
      background: $color-bg;
    }
  }

  &__planned-badge {
    @include brutalist-badge($color-accent-yellow);
    color: #000000;
    font-size: 0.5625rem;
    padding: 1px 4px;
  }

  &__time {
    font-size: $font-size-sm;
    font-weight: 700;
    color: $color-text-muted;
    min-width: 60px;
    padding-top: 2px;
    font-variant-numeric: tabular-nums;
  }

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: $space-sm;
    margin-bottom: $space-xs;
  }

  &__campaign {
    font-size: $font-size-xs;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: $color-text-secondary;
  }

  &__status {
    font-size: 0.625rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-left: auto;

    &.is-published { color: $color-success; }
    &.is-scheduled { color: $color-secondary; }
    &.is-failed { color: $color-danger; }
    &.is-pending_approval { color: $color-warning; }
    &.is-publishing { color: $color-accent-pink; }
    &.is-rate_limited { color: $color-danger; }
  }

  &__text {
    font-size: $font-size-sm;
    line-height: 1.5;
    color: $color-text;
    word-break: break-word;
  }

  &__link {
    display: inline-block;
    margin-top: $space-xs;
    font-size: $font-size-xs;
    font-weight: 700;
    color: $color-secondary;
    text-decoration: none;
    text-transform: uppercase;
    letter-spacing: 0.05em;

    &:hover { color: $color-primary; }
  }
}
</style>
