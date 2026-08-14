<template>
  <div>
    <Navbar />
    <div class="container">
      <h2>🔐 Gestión de Roles y Permisos</h2>
      <p class="subtitle">Administra los permisos de cada rol en el sistema</p>
      
      <div v-if="cargando" class="loading">⏳ Cargando datos...</div>
      
      <div v-else class="roles-grid">
        <div v-for="rol in roles" :key="rol.id" class="rol-card">
          <div class="rol-header">
            <div>
              <h3>{{ rol.nombre | capitalize }}</h3>
              <span class="rol-descripcion">{{ rol.descripcion }}</span>
            </div>
            <span class="rol-badge">{{ rol.permisos_count || 0 }} permisos</span>
          </div>
          
          <div class="permisos-list">
            <div v-for="modulo in modulos" :key="modulo" class="modulo-group">
              <div class="modulo-titulo">{{ modulo | capitalize }}</div>
              <div v-for="permiso in permisosPorModulo[modulo]" :key="permiso.id" class="permiso-item">
                <label class="checkbox-label">
                  <input 
                    type="checkbox" 
                    v-model="rolPermisos[rol.id][permiso.id]"
                    @change="marcarCambio(rol.id)"
                  />
                  <span>{{ permiso.descripcion }}</span>
                </label>
              </div>
            </div>
          </div>
          
          <div class="rol-actions">
            <span v-if="cambiosPendientes[rol.id]" class="cambios-pendientes">⚠️ Cambios sin guardar</span>
            <button @click="guardarCambios(rol.id)" class="btn-guardar-rol" :disabled="guardando">
              {{ guardando ? '⏳ Guardando...' : '💾 Guardar cambios' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import Navbar from '../components/Navbar.vue'
import api from '../services/api'
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()
const roles = ref([])
const permisos = ref([])
const rolPermisos = ref({})
const cambiosPendientes = ref({})
const cargando = ref(true)
const guardando = ref(false)

// Computed para agrupar permisos por módulo
const modulos = computed(() => {
  const modulosSet = new Set()
  permisos.value.forEach(p => {
    if (p.modulo) modulosSet.add(p.modulo)
  })
  return Array.from(modulosSet)
})

const permisosPorModulo = computed(() => {
  const grouped = {}
  modulos.value.forEach(mod => {
    grouped[mod] = permisos.value.filter(p => p.modulo === mod)
  })
  return grouped
})

const cargarRoles = async () => {
  try {
    const response = await api.get('/permisos/roles')
    roles.value = response.data
  } catch (error) {
    console.error('Error cargando roles:', error)
  }
}

const cargarPermisos = async () => {
  try {
    const response = await api.get('/permisos/permisos')
    permisos.value = response.data
  } catch (error) {
    console.error('Error cargando permisos:', error)
  }
}

const cargarPermisosPorRol = async () => {
  try {
    for (const rol of roles.value) {
      const response = await api.get(`/permisos/roles/${rol.id}/permisos`)
      const data = response.data
      
      // Inicializar estructura para este rol
      rolPermisos.value[rol.id] = {}
      data.forEach(permiso => {
        rolPermisos.value[rol.id][permiso.id] = permiso.tiene_permiso
      })
      
      // Contar permisos activos
      rol.permisos_count = data.filter(p => p.tiene_permiso).length
    }
  } catch (error) {
    console.error('Error cargando permisos por rol:', error)
  }
}

const marcarCambio = (rolId) => {
  cambiosPendientes.value[rolId] = true
}

const guardarCambios = async (rolId) => {
  guardando.value = true
  try {
    const permisosActivos = Object.keys(rolPermisos.value[rolId])
      .filter(key => rolPermisos.value[rolId][key] === true)
      .map(Number)
    
    await api.put(`/permisos/roles/${rolId}/permisos`, { permisos: permisosActivos })
    
    // Actualizar contador de permisos
    const rol = roles.value.find(r => r.id === rolId)
    if (rol) {
      rol.permisos_count = permisosActivos.length
    }
    
    cambiosPendientes.value[rolId] = false
    alert('✅ Permisos actualizados correctamente')
  } catch (error) {
    alert('❌ Error al actualizar permisos: ' + (error.response?.data?.error || error.message))
  } finally {
    guardando.value = false
  }
}

// Filtro para capitalizar texto
const capitalize = (text) => {
  if (!text) return ''
  return text.charAt(0).toUpperCase() + text.slice(1)
}

onMounted(async () => {
  cargando.value = true
  await cargarRoles()
  await cargarPermisos()
  await cargarPermisosPorRol()
  cargando.value = false
})
</script>

<style scoped>
.container {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.subtitle {
  color: #666;
  margin-bottom: 20px;
}

.loading {
  text-align: center;
  padding: 50px;
  font-size: 18px;
  color: #666;
}

.roles-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
  gap: 25px;
}

.rol-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  overflow: hidden;
}

.rol-header {
  background: #1e3c72;
  color: white;
  padding: 15px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.rol-header h3 {
  margin: 0;
  font-size: 18px;
  text-transform: uppercase;
}

.rol-descripcion {
  font-size: 13px;
  opacity: 0.8;
}

.rol-badge {
  background: rgba(255,255,255,0.2);
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
  white-space: nowrap;
}

.permisos-list {
  padding: 15px 20px;
  max-height: 400px;
  overflow-y: auto;
}

.modulo-group {
  margin-bottom: 15px;
}

.modulo-titulo {
  font-weight: 600;
  color: #1e3c72;
  font-size: 14px;
  text-transform: uppercase;
  border-bottom: 1px solid #eee;
  padding-bottom: 5px;
  margin-bottom: 8px;
}

.permiso-item {
  padding: 4px 0;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  font-size: 14px;
}

.checkbox-label input[type="checkbox"] {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

.rol-actions {
  padding: 12px 20px;
  border-top: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.cambios-pendientes {
  color: #e67e22;
  font-size: 13px;
}

.btn-guardar-rol {
  background: #2a5298;
  color: white;
  padding: 8px 20px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.3s;
}

.btn-guardar-rol:hover:not(:disabled) {
  background: #1e3c72;
}

.btn-guardar-rol:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .roles-grid {
    grid-template-columns: 1fr;
  }
}
</style>
