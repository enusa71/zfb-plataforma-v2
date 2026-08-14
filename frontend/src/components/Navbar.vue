<template>
  <nav class="navbar">
    <div class="nav-brand">
      <span class="logo">🏭</span>
      <span class="brand-text">WPA Industrial</span>
    </div>
    
    <div class="nav-links">
      <router-link to="/dashboard" class="nav-link">
        📊 Dashboard
      </router-link>
      
      <!-- Usuarios: Admin y Supervisor pueden ver -->
      <router-link 
        v-if="authStore.isAdmin || authStore.isSupervisor" 
        to="/usuarios" 
        class="nav-link"
      >
        👥 Usuarios
      </router-link>
      
      <!-- Roles y Permisos: Solo Admin -->
      <router-link v-if="authStore.isAdmin" to="/roles-permisos" class="nav-link">
        🔐 Roles y Permisos
      </router-link>
      
      <router-link to="/activos" class="nav-link">
        🏗️ Activos
      </router-link>
      
      <router-link to="/mantenimiento" class="nav-link">
        🔧 {{ authStore.isSeguridad ? 'Visita de Seguridad' : 'Mantenimiento' }}
      </router-link>
    </div>
    
    <div class="nav-user">
      <span class="user-area" :class="authStore.area_nombre">
        {{ authStore.area_nombre || 'Sin área' }}
      </span>
      <span class="user-name">{{ authStore.user?.nombre }}</span>
      <span class="user-role" :class="authStore.user?.rol">
        {{ authStore.user?.rol }}
      </span>
      <button @click="logout" class="logout-btn">
        🚪 Salir
      </button>
    </div>
  </nav>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const logout = () => {
  authStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.navbar {
  background: #1e3c72;
  color: white;
  padding: 0 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 64px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
}

.nav-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 20px;
  font-weight: 600;
}

.nav-links {
  display: flex;
  gap: 20px;
}

.nav-link {
  color: rgba(255,255,255,0.8);
  text-decoration: none;
  padding: 8px 16px;
  border-radius: 6px;
  transition: all 0.3s;
}

.nav-link:hover {
  background: rgba(255,255,255,0.1);
  color: white;
}

.nav-link.router-link-active {
  background: rgba(255,255,255,0.15);
  color: white;
}

.nav-user {
  display: flex;
  align-items: center;
  gap: 15px;
}

.user-area {
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
}

.user-area.mantenimiento {
  background: #d4edda;
  color: #155724;
}

.user-area.seguridad {
  background: #f8d7da;
  color: #721c24;
}

.user-name {
  color: white;
  font-weight: 500;
}

.user-role {
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
}

.user-role.admin {
  background: #f8d7da;
  color: #721c24;
}

.user-role.supervisor {
  background: #fff3cd;
  color: #856404;
}

.user-role.tecnico {
  background: #d1ecf1;
  color: #0c5460;
}

.logout-btn {
  background: rgba(255,255,255,0.1);
  color: white;
  border: none;
  padding: 6px 14px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.3s;
}

.logout-btn:hover {
  background: rgba(255,255,255,0.2);
}

@media (max-width: 768px) {
  .navbar {
    flex-wrap: wrap;
    height: auto;
    padding: 10px;
    gap: 10px;
  }
  
  .nav-links {
    flex-wrap: wrap;
    justify-content: center;
  }
  
  .nav-user {
    width: 100%;
    justify-content: center;
    flex-wrap: wrap;
  }
}
</style>
