<script setup lang="ts">
const props = defineProps<{
  messages: Array<{
    id: string;
    text: string;
    sender: 'user' | 'admin';
    senderName: string;
    createdAt: any;
  }>;
  loading: boolean;
  chatStatus?: 'open' | 'closed';
}>();

const emit = defineEmits<{
  send: [text: string];
}>();

const messageText = ref('');
const messagesContainer = ref<HTMLElement | null>(null);

function handleSend() {
  if (!messageText.value.trim()) return;
  emit('send', messageText.value.trim());
  messageText.value = '';
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
}

function formatTime(ts: any): string {
  if (!ts) return '';
  const date = ts.toDate ? ts.toDate() : new Date(ts.seconds * 1000);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function scrollToBottom() {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
    }
  });
}

watch(
  () => props.messages.length,
  () => scrollToBottom(),
);

onMounted(() => scrollToBottom());
</script>

<template>
  <div class="chat-window">
    <div v-if="loading" class="chat-window__loading">
      <LoadingSpinner />
    </div>

    <div v-else ref="messagesContainer" class="chat-window__messages">
      <div v-if="messages.length === 0" class="chat-window__empty">
        No messages yet. Start the conversation below.
      </div>

      <div
        v-for="msg in messages"
        :key="msg.id"
        class="chat-window__bubble"
        :class="msg.sender === 'user' ? 'chat-window__bubble--user' : 'chat-window__bubble--admin'"
      >
        <div class="chat-window__bubble-header">
          <span class="chat-window__sender">{{ msg.senderName }}</span>
          <span class="chat-window__time">{{ formatTime(msg.createdAt) }}</span>
        </div>
        <div class="chat-window__text">{{ msg.text }}</div>
      </div>
    </div>

    <div v-if="chatStatus === 'closed'" class="chat-window__closed">
      This conversation has been closed.
    </div>
    <div v-else class="chat-window__input-bar">
      <textarea
        v-model="messageText"
        class="chat-window__textarea"
        placeholder="Type a message..."
        rows="2"
        @keydown="handleKeydown"
      />
      <BaseButton size="sm" :disabled="!messageText.trim()" @click="handleSend">
        Send
      </BaseButton>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.chat-window {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 400px;
  max-height: 70vh;
  background: $color-surface;
  border: $border-style-heavy;

  &__loading {
    display: flex;
    justify-content: center;
    align-items: center;
    flex: 1;
    padding: $space-xl;
  }

  &__messages {
    flex: 1;
    overflow-y: auto;
    padding: $space-lg;
    display: flex;
    flex-direction: column;
    gap: $space-md;
  }

  &__empty {
    text-align: center;
    color: $color-text-secondary;
    padding: $space-xl;
    font-size: $font-size-sm;
  }

  &__bubble {
    max-width: 75%;
    padding: $space-sm $space-md;
    border: $border-style;

    &--user {
      align-self: flex-end;
      background: $color-primary;
      color: #000000;
      border-color: $color-primary;
    }

    &--admin {
      align-self: flex-start;
      background: $color-surface;
    }
  }

  &__bubble-header {
    display: flex;
    justify-content: space-between;
    gap: $space-md;
    margin-bottom: $space-xs;
  }

  &__sender {
    font-size: $font-size-xs;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  &__time {
    font-size: $font-size-xs;
    opacity: 0.7;
  }

  &__text {
    font-size: $font-size-sm;
    line-height: 1.5;
    white-space: pre-wrap;
    word-break: break-word;
  }

  &__closed {
    padding: $space-md $space-lg;
    text-align: center;
    font-size: $font-size-sm;
    color: $color-text-secondary;
    border-top: $border-style-heavy;
    background: $color-bg;
  }

  &__input-bar {
    display: flex;
    align-items: flex-end;
    gap: $space-sm;
    padding: $space-md;
    border-top: $border-style-heavy;
  }

  &__textarea {
    flex: 1;
    padding: $space-sm $space-md;
    border: $border-style;
    border-radius: 0;
    font-size: $font-size-sm;
    font-family: $font-family;
    color: $color-text;
    background: $color-bg;
    resize: none;
    min-height: 40px;

    &:focus {
      outline: none;
      border-color: $color-primary;
      box-shadow: 0 0 0 3px $color-primary;
    }
  }
}
</style>
