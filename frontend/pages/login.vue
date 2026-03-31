<script setup lang="ts">
definePageMeta({ layout: 'auth', middleware: ['guest'] });

const { login, error } = useAuth();

const email = ref('');
const password = ref('');
const loading = ref(false);

async function handleLogin() {
  loading.value = true;
  try {
    await login(email.value, password.value);
    navigateTo('/dashboard');
  } catch {
    // error is set by composable
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <form @submit.prevent="handleLogin">
    <h2>Log In</h2>

    <div v-if="error" class="text-danger mb-md">{{ error }}</div>

    <BaseInput v-model="email" label="Email" type="email" placeholder="you@example.com" required />
    <BaseInput v-model="password" label="Password" type="password" placeholder="Your password" required />

    <BaseButton type="submit" :loading="loading" style="width: 100%">
      Log In
    </BaseButton>

    <p class="mt-lg" style="text-align: center">
      Don't have an account? <NuxtLink to="/signup">Sign up</NuxtLink>
    </p>
  </form>
</template>
