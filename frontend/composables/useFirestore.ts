import {
  getFirestore,
  collection,
  doc,
  onSnapshot,
  query,
  type QueryConstraint,
  type DocumentData,
} from 'firebase/firestore';

export function useCollection<T = DocumentData>(
  collectionPath: string | Ref<string>,
  constraints: QueryConstraint[] = []
) {
  const firestore = getFirestore();
  const data = ref<T[]>([]);
  const loading = ref(true);
  const error = ref<Error | null>(null);

  let unsubscribe: (() => void) | null = null;

  function subscribe() {
    const path = unref(collectionPath);
    if (!path) return;

    loading.value = true;
    const q = query(collection(firestore, path), ...constraints);

    unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        data.value = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as T[];
        loading.value = false;
      },
      (err) => {
        error.value = err;
        loading.value = false;
      }
    );
  }

  if (import.meta.client) {
    subscribe();
  }

  onUnmounted(() => {
    unsubscribe?.();
  });

  return { data, loading, error };
}

export function useDocument<T = DocumentData>(docPath: string | Ref<string>) {
  const firestore = getFirestore();
  const data = ref<T | null>(null);
  const loading = ref(true);

  let unsubscribe: (() => void) | null = null;

  function subscribe() {
    const path = unref(docPath);
    if (!path) return;

    loading.value = true;
    unsubscribe = onSnapshot(
      doc(firestore, path),
      (snapshot) => {
        data.value = snapshot.exists()
          ? ({ id: snapshot.id, ...snapshot.data() } as T)
          : null;
        loading.value = false;
      }
    );
  }

  if (import.meta.client) {
    subscribe();
  }

  onUnmounted(() => {
    unsubscribe?.();
  });

  return { data, loading };
}
