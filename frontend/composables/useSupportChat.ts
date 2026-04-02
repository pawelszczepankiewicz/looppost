import {
  getFirestore,
  collection,
  doc,
  query,
  where,
  orderBy,
  onSnapshot,
  getDocs,
  addDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { useAuthStore } from '~/stores/auth';

interface ChatMessage {
  id: string;
  text: string;
  sender: 'user' | 'admin';
  senderName: string;
  createdAt: any;
}

interface SupportChat {
  id: string;
  orgId: string;
  orgName: string;
  userId: string;
  userEmail: string;
  userName: string;
  status: 'open' | 'closed';
  createdAt: any;
  updatedAt: any;
  lastMessage: string;
  lastMessageBy: 'user' | 'admin';
  unreadByAdmin: boolean;
}

export function useSupportChat() {
  const authStore = useAuthStore();
  const firestore = getFirestore();

  const chats = ref<SupportChat[]>([]);
  const loading = ref(true);

  // Open chat: real-time subscription
  const openChat = computed(() => chats.value.find((c) => c.status === 'open') || null);
  const openMessages = ref<ChatMessage[]>([]);

  // Closed chats: on-demand fetch
  const closedChats = computed(() => chats.value.filter((c) => c.status === 'closed'));
  const viewingClosedChatId = ref<string | null>(null);
  const closedMessages = ref<ChatMessage[]>([]);
  const closedMessagesLoading = ref(false);

  let unsubChats: (() => void) | null = null;
  let unsubOpenMessages: (() => void) | null = null;

  function subscribeToOpenMessages(chatId: string) {
    unsubOpenMessages?.();
    openMessages.value = [];
    const messagesRef = collection(firestore, 'support_chats', chatId, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));

    unsubOpenMessages = onSnapshot(q, (snapshot) => {
      openMessages.value = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      })) as ChatMessage[];
    });
  }

  async function viewClosedChat(chatId: string) {
    if (viewingClosedChatId.value === chatId) {
      // Toggle off
      viewingClosedChatId.value = null;
      closedMessages.value = [];
      return;
    }

    viewingClosedChatId.value = chatId;
    closedMessagesLoading.value = true;
    closedMessages.value = [];

    const messagesRef = collection(firestore, 'support_chats', chatId, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));
    const snapshot = await getDocs(q);

    closedMessages.value = snapshot.docs.map((d) => ({
      id: d.id,
      ...d.data(),
    })) as ChatMessage[];
    closedMessagesLoading.value = false;
  }

  function listen() {
    if (!authStore.orgId) return;

    loading.value = true;
    const chatsRef = collection(firestore, 'support_chats');
    const q = query(chatsRef, where('orgId', '==', authStore.orgId));

    unsubChats = onSnapshot(q, (snapshot) => {
      chats.value = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() }) as SupportChat)
        .sort((a, b) => {
          const aTime = a.updatedAt?.seconds || 0;
          const bTime = b.updatedAt?.seconds || 0;
          return bTime - aTime;
        });

      // Subscribe to open chat messages (auto-switch when new open chat appears)
      const open = chats.value.find((c) => c.status === 'open');
      if (open) {
        // Only resubscribe if the open chat changed
        const currentSubId = openChat.value?.id;
        if (!unsubOpenMessages || currentSubId !== open.id) {
          subscribeToOpenMessages(open.id);
        }
      } else {
        // No open chat — clean up
        unsubOpenMessages?.();
        unsubOpenMessages = null;
        openMessages.value = [];
      }

      loading.value = false;
    }, (err) => {
      console.error('Support chat listener error:', err);
      loading.value = false;
    });
  }

  async function createChat() {
    if (!authStore.orgId) return;

    // Clear closed chat view when starting new conversation
    viewingClosedChatId.value = null;
    closedMessages.value = [];

    await addDoc(collection(firestore, 'support_chats'), {
      orgId: authStore.orgId,
      orgName: authStore.organization?.name || '',
      userId: authStore.uid,
      userEmail: authStore.userProfile?.email || '',
      userName: authStore.userProfile?.displayName || '',
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastMessage: '',
      lastMessageBy: 'user',
      unreadByAdmin: false,
    });
    // onSnapshot will pick up the new chat and subscribe to its messages
  }

  async function sendMessage(text: string) {
    if (!openChat.value || !text.trim()) return;

    const chatId = openChat.value.id;
    const messagesRef = collection(firestore, 'support_chats', chatId, 'messages');

    await addDoc(messagesRef, {
      text: text.trim(),
      sender: 'user',
      senderName: authStore.userProfile?.displayName || 'User',
      createdAt: serverTimestamp(),
    });

    await updateDoc(doc(firestore, 'support_chats', chatId), {
      lastMessage: text.trim().slice(0, 100),
      updatedAt: serverTimestamp(),
      lastMessageBy: 'user',
      unreadByAdmin: true,
    });
  }

  onUnmounted(() => {
    unsubChats?.();
    unsubOpenMessages?.();
  });

  return {
    chats,
    openChat,
    openMessages,
    closedChats,
    viewingClosedChatId,
    closedMessages,
    closedMessagesLoading,
    loading,
    listen,
    viewClosedChat,
    createChat,
    sendMessage,
  };
}
