<template>
  <div class="login-container">
    <div class="login-box">
      <div class="logo">
        <h1>🏭 WPA Industrial</h1>
        <p>Sistema de Mantenimiento</p>
      </div>
      
      <form @submit.prevent="handleLogin">
        <div class="form-group">
          <label>Usuario</label>
          <input 
            v-model="username" 
            type="text" 
            placeholder="Ingrese su usuario"
            required
            autofocus
          />
        </div>
        
        <div class="form-group">
          <label>Contraseña</label>
          <input 
            v-model="password" 
            type="password" 
            placeholder="●●●●●●●●"
            required
          />
        </div>
        
        <button type="submit" :disabled="loading">
          <span v-if="loading">⏳ Ingresando...</span>
          <span v-else>🚪 Ingresar</span>
        </button>
        
        <div v-if="error" class="error-message">
          ❌ {{ error }}
        </div>
      </form>
      
      <div class="footer">
        <small>Versión 2.0 | Zona Franca Industrial</small>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const username = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

const handleLogin = async () => {
  loading.value = true
  error.value = ''
  
  const result = await authStore.login(username.value, password.value)
  
  if (result.success) {
    router.push('/dashboard')
  } else {
    error.value = result.error
  }
  
  loading.value = false
}
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%);
}

.login-box {
  background: white;
  padding: 40px;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0,0,0,0.3);
  width: 100%;
  max-width: 400px;
}

.logo {
  text-align: center;
  margin-bottom: 30px;
}

.logo h1 {
  color: #1e3c72;
  font-size: 28px;
  margin: 0;
}

.logo p {
  color: #666;
  margin: 5px 0 0;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  color: #333;
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 12px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 16px;
  transition: border-color 0.3s;
  box-sizing: border-box;
}

.form-group input:focus {
  border-color: #2a5298;
  outline: none;
}

button {
  width: 100%;
  padding: 14px;
  background: #2a5298;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.3s;
}

button:hover:not(:disabled) {
  background: #1e3c72;
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.error-message {
  margin-top: 15px;
  padding: 10px;
  background: #fee;
  color: #c00;
  border-radius: 8px;
  text-align: center;
}

.footer {
  margin-top: 20px;
  text-align: center;
  color: #999;
}
</style>