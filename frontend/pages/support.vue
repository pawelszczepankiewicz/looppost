<script setup lang="ts">
import { useSupportChat } from '~/composables/useSupportChat';
import { useAuthStore } from '~/stores/auth';

definePageMeta({ layout: 'default', middleware: ['auth'] });

const authStore = useAuthStore();
const {
  openChat, openMessages,
  closedChats, viewingClosedChatId, closedMessages, closedMessagesLoading,
  loading, listen, viewClosedChat, createChat, sendMessage,
} = useSupportChat();

const stopWatch = watch(
  () => authStore.orgId,
  (orgId) => {
    if (orgId) {
      listen();
      stopWatch();
    }
  },
  { immediate: true },
);

function formatDate(ts: any): string {
  if (!ts) return '';
  const date = ts.toDate ? ts.toDate() : new Date(ts.seconds * 1000);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
</script>

<template>
  <div>
    <h1 class="mb-lg">Support</h1>

    <ProFeatureGate
      feature-name="Support Chat"
      feature-description="Get direct support from our team via live chat. Ask questions, report issues, and get help with your campaigns — all in real-time."
    >
      <div v-if="loading" style="text-align: center; padding: 3rem">
        <LoadingSpinner />
      </div>

      <template v-else>
        <!-- Active open chat -->
        <template v-if="openChat">
          <ChatWindow
            :messages="openMessages"
            :loading="false"
            :chat-status="openChat.status"
            @send="sendMessage"
          />
        </template>

        <!-- No open chat: show start button -->
        <div v-else class="support-start">
          <BaseCard padding="lg">
            <h2 class="support-start__title">Need help?</h2>
            <p class="support-start__desc">
              Start a conversation with our support team. We'll get back to you as soon as possible.
            </p>
            <BaseButton @click="createChat">Start a conversation</BaseButton>
          </BaseCard>
        </div>

        <!-- Past conversations -->
        <div v-if="closedChats.length > 0" class="support-history">
          <h2 class="support-history__heading">Past conversations</h2>

          <div v-for="chat in closedChats" :key="chat.id" class="support-history__entry">
            <div
              class="support-history__item"
              :class="{ 'support-history__item--active': viewingClosedChatId === chat.id }"
              @click="viewClosedChat(chat.id)"
            >
              <div class="support-history__item-row">
                <span class="support-history__date">{{ formatDate(chat.createdAt) }}</span>
                <span class="support-history__toggle">{{ viewingClosedChatId === chat.id ? 'Hide' : 'View' }}</span>
              </div>
              <p class="support-history__preview">{{ chat.lastMessage || 'No messages' }}</p>
            </div>

            <!-- Expanded: show read-only messages for this specific closed chat -->
            <div v-if="viewingClosedChatId === chat.id" class="support-history__messages">
              <div v-if="closedMessagesLoading" style="text-align: center; padding: 1rem">
                <LoadingSpinner />
              </div>
              <ChatWindow
                v-else
                :messages="closedMessages"
                :loading="false"
                chat-status="closed"
              />
            </div>
          </div>
        </div>
      </template>
    </ProFeatureGate>
  </div>
</template>

<style lang="scss" scoped>
.support-start {
  display: flex;
  justify-content: center;
  padding: $space-xl 0;

  &__title {
    @include heading-style;
    font-size: $font-size-lg;
    margin-bottom: $space-sm;
  }

  &__desc {
    color: $color-text-secondary;
    font-size: $font-size-sm;
    margin-bottom: $space-lg;
    line-height: 1.6;
  }
}

.support-history {
  margin-top: $space-xl;

  &__heading {
    @include heading-style;
    font-size: $font-size-base;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-bottom: $space-md;
  }

  &__entry {
    margin-bottom: $space-md;
  }

  &__item {
    padding: $space-sm $space-md;
    border: $border-style;
    cursor: pointer;
    transition: all $transition-fast;

    &:hover {
      background: #000000;
      color: #FFFFFF;
    }

    &--active {
      border-color: $color-primary;
    }
  }

  &__item-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: $space-xs;
  }

  &__date {
    font-size: $font-size-sm;
    font-weight: 700;
  }

  &__toggle {
    font-size: $font-size-xs;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: $color-text-secondary;
  }

  &__preview {
    font-size: $font-size-sm;
    color: $color-text-secondary;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__messages {
    border: $border-style;
    border-top: none;
  }
}
</style>
