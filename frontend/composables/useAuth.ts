import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';

function friendlyError(code: string): string {
  const map: Record<string, string> = {
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/invalid-credential': 'Invalid email or password.',
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/too-many-requests': 'Too many attempts. Please wait and try again.',
    'auth/network-request-failed': 'Network error. Check your connection.',
    'auth/operation-not-allowed': 'Email/password sign-in is not enabled.',
    'auth/invalid-api-key': 'App configuration error. Contact support.',
  };
  return map[code] || 'Something went wrong. Please try again.';
}

export function useAuth() {
  const auth = getAuth();
  const user = useState<User | null>('auth-user', () => null);
  const loading = useState('auth-loading', () => true);
  const error = ref<string | null>(null);

  if (import.meta.client) {
    onAuthStateChanged(auth, (firebaseUser) => {
      user.value = firebaseUser;
      loading.value = false;
    });
  }

  async function login(email: string, password: string) {
    error.value = null;
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      return cred.user;
    } catch (err: any) {
      error.value = friendlyError(err.code);
      throw err;
    }
  }

  async function signup(email: string, password: string) {
    error.value = null;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      return cred.user;
    } catch (err: any) {
      error.value = friendlyError(err.code);
      throw err;
    }
  }

  async function logout() {
    await signOut(auth);
    navigateTo('/login');
  }

  return { user, loading, error, login, signup, logout };
}
