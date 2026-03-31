<script setup lang="ts">
definePageMeta({ layout: 'auth', middleware: ['guest'] });

const { signup, error } = useAuth();

const email = ref('');
const password = ref('');
const confirmPassword = ref('');
const loading = ref(false);
const validationError = ref<string | null>(null);

async function handleSignup() {
  validationError.value = null;

  if (password.value.length < 8) {
    validationError.value = 'Password must be at least 8 characters';
    return;
  }

  if (password.value !== confirmPassword.value) {
    validationError.value = 'Passwords do not match';
    return;
  }

  loading.value = true;
  try {
    await signup(email.value, password.value);
    navigateTo('/dashboard');
  } catch {
    // error is set by composable
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <form @submit.prevent="handleSignup">
    <h2>Create Account</h2>

    <div v-if="error || validationError" class="text-danger mb-md">
      {{ validationError || error }}
    </div>

    <BaseInput v-model="email" label="Email" type="email" placeholder="you@example.com" required />
    <BaseInput v-model="password" label="Password" type="password" placeholder="Min 8 characters" required />
    <BaseInput v-model="confirmPassword" label="Confirm Password" type="password" placeholder="Repeat password" required />

    <BaseButton type="submit" :loading="loading" style="width: 100%">
      Create Account
    </BaseButton>

    <p class="mt-lg" style="text-align: center">
      Already have an account? <NuxtLink to="/login">Log in</NuxtLink>
    </p>
  </form>
</template>
