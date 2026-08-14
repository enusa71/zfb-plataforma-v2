<template>
  <router-view />
</template>

<script setup>
import { onMounted } from 'vue'
import { useAuthStore } from './stores/auth'

const authStore = useAuthStore()

onMounted(() => {
  const token = localStorage.getItem('token')
  if (token && !authStore.isAuthenticated) {
    authStore.token = token
    authStore.user = JSON.parse(localStorage.getItem('user') || 'null')
  }
})
</script>