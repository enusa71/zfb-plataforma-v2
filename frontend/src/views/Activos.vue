<template>
  <div>
    <Navbar />
    <div class="container">
      <div class="header">
        <h2>🏗️ Gestión de Activos</h2>
        
        <!-- Debug info -->
        <div style="font-size:12px; color:#999; background:#f5f5f5; padding:5px 10px; border-radius:5px; margin-bottom:10px;">
          Debug: Rol={{ authStore.user?.rol }} | isAdmin={{ authStore.isAdmin }} | Área={{ authStore.area_nombre }}
        </div>
        
        <!-- Botón Nuevo Activo: Admin o Supervisor -->
        <button 
          v-if="authStore.canManage" 
          @click="abrirModalNuevo" 
          class="btn-nuevo"
        >
          ➕ Nuevo Activo
        </button>
      </div>

      <!-- Filtros -->
      <div class="filtros">
        <div v-if="authStore.isAdmin" class="filtro-grupo">
          <label>Filtrar por área:</label>
          <select v-model="filtroArea" @change="cargarActivos">
            <option value="">Todos los activos</option>
            <option value="mantenimiento">Mantenimiento</option>
            <option value="seguridad">Seguridad</option>
          </select>
        </div>
        
        <div v-else class="filtro-grupo">
          <span class="filtro-area-fija">
            📂 Área: <strong>{{ authStore.area_nombre || 'Sin área' }}</strong>
          </span>
        </div>
        
        <span v-if="authStore.isTecnico" class="filtro-info" style="background: #fff3cd; color: #856404;">
          👁️ Modo solo lectura
        </span>
      </div>

      <!-- Tabla de activos -->
      <div class="tabla-container">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Código</th>
              <th>Nombre</th>
              <th>Tipo</th>
              <th>Ubicación</th>
              <th>Área</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="activo in activos" :key="activo.id">
              <td>{{ activo.id }}</td>
              <td><strong>{{ activo.codigo }}</strong></td>
              <td>{{ activo.nombre }}</td>
              <td>{{ activo.tipo }}</td>
              <td>{{ activo.ubicacion || '-' }}</td>
              <td>
                <span :class="'area-' + activo.area">{{ activo.area || '-' }}</span>
              </td>
              <td class="acciones">
                <button 
                  v-if="authStore.canManage" 
                  @click="editarActivo(activo)" 
                  class="btn-editar"
                >
                  ✏️ Editar
                </button>
                <button 
                  v-if="authStore.canDelete" 
                  @click="confirmarEliminar(activo)" 
                  class="btn-eliminar"
                >
                  🗑️ Eliminar
                </button>
                <span v-if="authStore.isTecnico" class="solo-lectura">
                  👁️ Solo lectura
                </span>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="activos.length === 0" class="sin-datos">No hay activos registrados en tu área</p>
      </div>
    </div>

    <!-- Modal de confirmación -->
    <div v-if="mostrarConfirmacion" class="modal" @click.self="cerrarConfirmacion">
      <div class="modal-content" style="max-width: 400px;">
        <h3>⚠️ Confirmar eliminación</h3>
        <p>{{ mensajeConfirmacion }}</p>
        <div class="modal-actions">
          <button @click="cerrarConfirmacion" class="btn-cancelar">Cancelar</button>
          <button @click="ejecutarEliminacion" class="btn-eliminar" style="background: #e53e3e;">🗑️ Eliminar</button>
        </div>
      </div>
    </div>

    <!-- Modal -->
    <div v-if="mostrarModal && authStore.canManage" class="modal" @click.self="cerrarModal">
      <div class="modal-content">
        <h3>{{ esEdicion ? '✏️ Editar Activo' : '➕ Nuevo Activo' }}</h3>
        <form @submit.prevent="guardarActivo">
          <div class="form-group">
            <label>Código *</label>
            <input v-model="form.codigo" required />
          </div>
          <div class="form-group">
            <label>Nombre *</label>
            <input v-model="form.nombre" required />
          </div>
          <div class="form-group">
            <label>Tipo *</label>
            <input v-model="form.tipo" placeholder="ej: bodega, equipo, camara" required />
          </div>
          <div class="form-group">
            <label>Ubicación</label>
            <input v-model="form.ubicacion" placeholder="ej: Zona A, Patio 1" />
          </div>
          <div class="form-group">
            <label>Área</label>
            <select v-model="form.area" :disabled="!authStore.isAdmin">
              <option v-if="authStore.isAdmin" value="">Sin área</option>
              <option v-if="authStore.isAdmin" value="mantenimiento">Mantenimiento</option>
              <option v-if="authStore.isAdmin" value="seguridad">Seguridad</option>
              <option v-if="!authStore.isAdmin" :value="areaFija" selected>
                {{ areaFija === 'mantenimiento' ? 'Mantenimiento' : 'Seguridad' }}
              </option>
            </select>
            <small v-if="!authStore.isAdmin" class="area-fija-info">
              🔒 El área está fija en <strong>{{ areaFija === 'mantenimiento' ? 'Mantenimiento' : 'Seguridad' }}</strong> para tu perfil
            </small>
          </div>
          <div class="modal-actions">
            <button type="button" @click="cerrarModal" class="btn-cancelar">Cancelar</button>
            <button type="submit" class="btn-guardar">💾 Guardar</button>
          </div>
        </form>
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

const activos = ref([])
const filtroArea = ref('')
const mostrarModal = ref(false)
const esEdicion = ref(false)
const mostrarConfirmacion = ref(false)
const mensajeConfirmacion = ref('')
const activoAEliminar = ref(null)

const form = ref({
  id: null,
  codigo: '',
  nombre: '',
  tipo: '',
  ubicacion: '',
  area: ''
})

const areaFija = computed(() => {
  if (authStore.isAdmin) return null
  return authStore.area_nombre || 'mantenimiento'
})

const cargarActivos = async () => {
  try {
    const params = {}
    if (!authStore.isAdmin && authStore.area_nombre) {
      params.area = authStore.area_nombre
      filtroArea.value = authStore.area_nombre
    } else if (filtroArea.value) {
      params.area = filtroArea.value
    }
    const response = await api.get('/activos', { params })
    activos.value = response.data
  } catch (error) {
    console.error('Error cargando activos:', error)
  }
}

const abrirModalNuevo = () => {
  esEdicion.value = false
  form.value = {
    id: null,
    codigo: '',
    nombre: '',
    tipo: '',
    ubicacion: '',
    area: areaFija.value || ''
  }
  mostrarModal.value = true
}

const editarActivo = (activo) => {
  esEdicion.value = true
  form.value = { ...activo }
  if (!authStore.isAdmin) {
    form.value.area = areaFija.value
  }
  mostrarModal.value = true
}

const cerrarModal = () => {
  mostrarModal.value = false
}

const guardarActivo = async () => {
  try {
    const payload = { ...form.value }
    if (!authStore.isAdmin) {
      payload.area = areaFija.value
    }
    
    if (esEdicion.value) {
      await api.put(`/activos/${form.value.id}`, payload)
    } else {
      await api.post('/activos', payload)
    }
    await cargarActivos()
    cerrarModal()
  } catch (error) {
    alert('❌ Error: ' + (error.response?.data?.error || error.message))
  }
}

const confirmarEliminar = (activo) => {
  activoAEliminar.value = activo
  mensajeConfirmacion.value = `¿Estás seguro de eliminar el activo "${activo.codigo} - ${activo.nombre}"?`
  mostrarConfirmacion.value = true
}

const cerrarConfirmacion = () => {
  mostrarConfirmacion.value = false
  activoAEliminar.value = null
}

const ejecutarEliminacion = async () => {
  if (!activoAEliminar.value) return
  
  try {
    const id = activoAEliminar.value.id
    console.log(`🔍 Verificando mantenimientos para activo ${id}...`)
    
    const response = await api.get(`/mantenimiento/activo/${id}`)
    const mantenimientos = response.data || []
    
    if (mantenimientos.length > 0) {
      alert(`⚠️ No se puede eliminar este activo porque tiene ${mantenimientos.length} mantenimiento(s) asociado(s).`)
      cerrarConfirmacion()
      return
    }
    
    await api.delete(`/activos/${id}`)
    await cargarActivos()
    alert('✅ Activo eliminado correctamente')
    cerrarConfirmacion()
  } catch (error) {
    if (error.response?.status === 429) {
      alert('⚠️ Demasiadas peticiones. Espera unos segundos e intenta de nuevo.')
    } else if (error.response?.status === 404) {
      alert('⚠️ El activo ya fue eliminado o no existe.')
    } else {
      alert('❌ Error al eliminar: ' + (error.response?.data?.error || error.message))
    }
    cerrarConfirmacion()
  }
}

onMounted(() => {
  cargarActivos()
})
</script>

<style scoped>
.container { padding: 20px; max-width: 1200px; margin: 0 auto; }
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 10px; }

.btn-nuevo { 
  background: #2a5298; 
  color: white; 
  padding: 10px 20px; 
  border: none; 
  border-radius: 8px; 
  cursor: pointer; 
  font-size: 16px; 
  font-weight: 600; 
}

.filtros { 
  display: flex; 
  gap: 15px; 
  align-items: center; 
  margin-bottom: 20px; 
  flex-wrap: wrap; 
}

.filtro-grupo {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filtro-grupo label {
  font-weight: 500;
  color: #333;
  font-size: 14px;
}

.filtros select { 
  padding: 10px; 
  border: 2px solid #e0e0e0; 
  border-radius: 8px; 
  font-size: 16px; 
}

.filtro-area-fija { 
  font-size: 14px; 
  color: #1e3c72; 
  background: #e8f4fd; 
  padding: 8px 16px; 
  border-radius: 20px; 
  font-weight: 600;
}

.filtro-info { 
  font-size: 14px; 
  padding: 5px 12px; 
  border-radius: 20px; 
}

.tabla-container { 
  background: white; 
  border-radius: 12px; 
  box-shadow: 0 2px 10px rgba(0,0,0,0.1); 
  overflow: hidden; 
}

table { 
  width: 100%; 
  border-collapse: collapse; 
}

thead { 
  background: #f7fafc; 
}

th { 
  padding: 12px 15px; 
  text-align: left; 
  font-weight: 600; 
  color: #4a5568; 
  border-bottom: 2px solid #e2e8f0; 
}

td { 
  padding: 12px 15px; 
  border-bottom: 1px solid #e2e8f0; 
}

.acciones { 
  display: flex; 
  gap: 8px; 
  align-items: center; 
  flex-wrap: wrap; 
}

.btn-editar { 
  background: #4299e1; 
  color: white; 
  border: none; 
  padding: 5px 12px; 
  border-radius: 5px; 
  cursor: pointer; 
}

.btn-eliminar { 
  background: #fc8181; 
  color: white; 
  border: none; 
  padding: 5px 12px; 
  border-radius: 5px; 
  cursor: pointer; 
}

.solo-lectura { 
  color: #999; 
  font-size: 13px; 
  font-style: italic; 
}

.area-mantenimiento { 
  background: #d4edda; 
  color: #155724; 
  padding: 2px 10px; 
  border-radius: 20px; 
  font-size: 12px; 
  font-weight: 600; 
}

.area-seguridad { 
  background: #f8d7da; 
  color: #721c24; 
  padding: 2px 10px; 
  border-radius: 20px; 
  font-size: 12px; 
  font-weight: 600; 
}

.sin-datos { 
  padding: 40px; 
  text-align: center; 
  color: #999; 
}

.area-fija-info { 
  display: block; 
  margin-top: 5px; 
  color: #2a5298; 
  font-size: 13px; 
}

/* Modal */
.modal { 
  position: fixed; 
  top: 0; 
  left: 0; 
  width: 100%; 
  height: 100%; 
  background: rgba(0,0,0,0.5); 
  display: flex; 
  justify-content: center; 
  align-items: center; 
  z-index: 1000; 
}

.modal-content { 
  background: white; 
  padding: 30px; 
  border-radius: 12px; 
  width: 90%; 
  max-width: 500px; 
}

.modal-content h3 { 
  margin-bottom: 20px; 
  color: #1e3c72; 
}

.form-group { 
  margin-bottom: 15px; 
}

.form-group label { 
  display: block; 
  font-weight: 500; 
  margin-bottom: 5px; 
  color: #333; 
}

.form-group input, 
.form-group select { 
  width: 100%; 
  padding: 10px; 
  border: 2px solid #e0e0e0; 
  border-radius: 8px; 
  font-size: 16px; 
  box-sizing: border-box; 
}

.form-group input:focus, 
.form-group select:focus { 
  border-color: #2a5298; 
  outline: none; 
}

.form-group select:disabled { 
  background: #f0f0f0; 
  cursor: not-allowed; 
}

.modal-actions { 
  display: flex; 
  gap: 10px; 
  margin-top: 20px; 
}

.btn-cancelar { 
  flex: 1; 
  padding: 12px; 
  background: #e2e8f0; 
  border: none; 
  border-radius: 8px; 
  font-size: 16px; 
  cursor: pointer; 
}

.btn-guardar { 
  flex: 2; 
  padding: 12px; 
  background: #2a5298; 
  color: white; 
  border: none; 
  border-radius: 8px; 
  font-size: 16px; 
  font-weight: 600; 
  cursor: pointer; 
}

@media (max-width: 768px) { 
  .filtros { 
    flex-direction: column; 
    align-items: stretch; 
  } 
  .acciones { 
    flex-direction: column; 
  } 
}
</style>
