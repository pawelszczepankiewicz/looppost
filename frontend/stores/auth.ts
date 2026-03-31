import { defineStore } from 'pinia';
import { getAuth, onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { getFirestore, doc, onSnapshot } from 'firebase/firestore';
import type { User, Organization, Subscription, Tier } from '~/types';

export const useAuthStore = defineStore('auth', () => {
  const firebaseUser = ref<FirebaseUser | null>(null);
  const userProfile = ref<User | null>(null);
  const organization = ref<Organization | null>(null);
  const subscription = ref<Subscription | null>(null);
  const loading = ref(true);

  const unsubs: (() => void)[] = [];

  function init() {
    const auth = getAuth();
    const firestore = getFirestore();

    onAuthStateChanged(auth, (user) => {
      firebaseUser.value = user;

      // Clean up previous listeners
      unsubs.forEach(u => u());
      unsubs.length = 0;

      if (user) {
        // Listen to user profile
        unsubs.push(
          onSnapshot(doc(firestore, 'users', user.uid), (snap) => {
            if (!snap.exists()) {
              userProfile.value = null;
              loading.value = false;
              return;
            }
            userProfile.value = { id: snap.id, ...snap.data() } as User;

            const orgId = snap.data()?.orgId;
            if (orgId) {
              // Listen to org
              unsubs.push(
                onSnapshot(doc(firestore, 'organizations', orgId), (orgSnap) => {
                  organization.value = orgSnap.exists()
                    ? { id: orgSnap.id, ...orgSnap.data() } as Organization
                    : null;
                  loading.value = false;
                })
              );

              // Listen to subscription
              unsubs.push(
                onSnapshot(doc(firestore, 'subscriptions', orgId), (subSnap) => {
                  subscription.value = subSnap.exists()
                    ? subSnap.data() as Subscription
                    : null;
                })
              );
            } else {
              loading.value = false;
            }
          })
        );
      } else {
        userProfile.value = null;
        organization.value = null;
        subscription.value = null;
        loading.value = false;
      }
    });
  }

  const isAuthenticated = computed(() => !!firebaseUser.value);
  const tier = computed<Tier>(() => (organization.value?.tier || 'free') as Tier);
  const orgId = computed(() => userProfile.value?.orgId || '');
  const uid = computed(() => firebaseUser.value?.uid || '');
  const usage = computed(() => organization.value?.usage || {
    postsThisMonth: 0, aiCallsThisMonth: 0, imagesThisMonth: 0,
  });

  return {
    firebaseUser, userProfile, organization, subscription,
    loading, isAuthenticated, tier, orgId, uid, usage, init,
  };
});
