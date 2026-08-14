<template>
  <div>
    <Navbar />
    <div class="container">
      <div class="header">
        <h2>👥 Gestión de Usuarios</h2>
        <button v-if="authStore.canManage" @click="abrirModalNuevo" class="btn-nuevo">
          ➕ Nuevo Usuario
        </button>
      </div>

      <div class="tabla-container">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Usuario</th>
              <th>Nombre</th>
              <th>Rol</th>
              <th>Área</th>
              <th>Activo</th>
              <th>Mantenimientos</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="usuario in usuarios" :key="usuario.id">
              <td>{{ usuario.id }}</td>
              <td>{{ usuario.username }}</td>
              <td>{{ usuario.nombre }}</td>
              <td>
                <span :class="'role-' + usuario.rol">{{ usuario.rol }}</span>
              </td>
              <td>
                <span :class="'area-' + usuario.area_nombre">
                  {{ usuario.area_nombre || 'Sin área' }}
                </span>
              </td>
              <td>
                <span :class="usuario.activo ? 'activo' : 'inactivo'">
                  {{ usuario.activo ? '✅ Sí' : '❌ No' }}
                </span>
              </td>
              <td>
                <span class="badge-mantenimientos">
                  {{ usuario.total_mantenimientos || 0 }}
                </span>
              </td>
              <td class="acciones">
                <button 
                  v-if="authStore.canManage" 
                  @click="editarUsuario(usuario)" 
                  class="btn-editar"
                >
                  ✏️ Editar
                </button>
                <button 
                  v-if="authStore.canDelete" 
                  @click="confirmarEliminar(usuario)" 
                  class="btn-eliminar"
                  :disabled="usuario.total_mantenimientos > 0"
                  :title="usuario.total_mantenimientos > 0 ? 'No se puede eliminar porque tiene mantenimientos asociados' : ''"
                >
                  🗑️ Eliminar
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="usuarios.length === 0" class="sin-datos">No hay usuarios registrados</p>
      </div>
    </div>

    <!-- Modal de confirmación de eliminación -->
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

    <!-- Modal de Usuario -->
    <div v-if="mostrarModal && authStore.canManage" class="modal" @click.self="cerrarModal">
      <div class="modal-content">
        <h3>{{ esEdicion ? '✏️ Editar Usuario' : '➕ Nuevo Usuario' }}</h3>
        <form @submit.prevent="guardarUsuario">
          <div class="form-group">
            <label>Usuario *</label>
            <input v-model="form.username" required />
          </div>
          <div class="form-group">
            <label>Nombre *</label>
            <input v-model="form.nombre" required />
          </div>
          <div class="form-group">
            <label>Rol *</label>
            <select v-model="form.rol" required>
              <option value="admin">admin</option>
              <option value="supervisor">supervisor</option>
              <option value="tecnico">tecnico</option>
            </select>
          </div>
          <div class="form-group">
            <label>Área</label>
            <select v-if="authStore.isAdmin" v-model="form.area_id">
              <option :value="null">Sin área</option>
              <option v-for="area in areas" :key="area.id" :value="area.id">
                {{ area.nombre }}
              </option>
            </select>
            <div v-else class="area-fija">
              <span class="area-fija-texto">
                {{ areaPreseleccionada }}
              </span>
              <small class="area-fija-info">
                🔒 El área se asigna automáticamente según tu perfil
              </small>
            </div>
          </div>
          <div class="form-group">
            <label>Contraseña {{ esEdicion ? '(dejar en blanco para mantener)' : '*' }}</label>
            <input v-model="form.password" type="password" :required="!esEdicion" />
          </div>
          <div class="form-group checkbox">
            <label>
              <input v-model="form.activo" type="checkbox" />
              Activo
            </label>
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

const usuarios = ref([])
const areas = ref([])
const mostrarModal = ref(false)
const esEdicion = ref(false)
const mostrarConfirmacion = ref(false)
const mensajeConfirmacion = ref('')
const usuarioAEliminar = ref(null)

const form = ref({
  id: null,
  username: '',
  nombre: '',
  rol: 'tecnico',
  area_id: null,
  area_nombre: '',
  activo: true,
  password: ''
})

const originalAreaId = ref(null)

const areaPreseleccionada = computed(() => {
  if (authStore.isAdmin) return null
  return authStore.area_nombre || 'Sin área'
})

const cargarUsuarios = async () => {
  try {
    const response = await api.get('/usuarios')
    usuarios.value = response.data
    console.log('✅ Usuarios cargados:', usuarios.value.length)
  } catch (error) {
    console.error('Error cargando usuarios:', error)
  }
}

const cargarAreas = async () => {
  try {
    const response = await api.get('/areas')
    areas.value = response.data
  } catch (error) {
    console.error('Error cargando áreas:', error)
  }
}

const abrirModalNuevo = () => {
  esEdicion.value = false
  const areaId = authStore.isAdmin ? null : (authStore.area_id || null)
  const areaNombre = authStore.isAdmin ? '' : (authStore.area_nombre || '')
  
  form.value = {
    id: null,
    username: '',
    nombre: '',
    rol: 'tecnico',
    area_id: areaId,
    area_nombre: areaNombre,
    activo: true,
    password: ''
  }
  originalAreaId.value = areaId
  mostrarModal.value = true
}

const editarUsuario = (usuario) => {
  esEdicion.value = true
  form.value = {
    ...usuario,
    area_id: usuario.area_id || null,
    area_nombre: usuario.area_nombre || '',
    password: ''
  }
  originalAreaId.value = usuario.area_id || null
  mostrarModal.value = true
}

const cerrarModal = () => {
  mostrarModal.value = false
}

const guardarUsuario = async () => {
  try {
    const payload = {
      username: form.value.username,
      nombre: form.value.nombre,
      rol: form.value.rol,
      activo: form.value.activo
    }
    
    if (form.value.password) {
      payload.password = form.value.password
    }
    
    if (authStore.isAdmin && form.value.area_id !== originalAreaId.value) {
      payload.area_id = form.value.area_id ? parseInt(form.value.area_id) : null
    } else if (!esEdicion.value && !authStore.isAdmin) {
      payload.area_id = authStore.area_id || null
    }
    
    if (esEdicion.value) {
      await api.put(`/usuarios/${form.value.id}`, payload)
    } else {
      await api.post('/usuarios', payload)
    }
    await cargarUsuarios()
    cerrarModal()
  } catch (error) {
    alert('❌ Error: ' + (error.response?.data?.error || error.message))
  }
}

const confirmarEliminar = (usuario) => {
  if (usuario.total_mantenimientos > 0) {
    alert(`⚠️ No se puede eliminar este usuario porque tiene ${usuario.total_mantenimientos} mantenimiento(s) asociado(s).`)
    return
  }
  usuarioAEliminar.value = usuario
  mensajeConfirmacion.value = `¿Estás seguro de eliminar al usuario "${usuario.username}"?`
  mostrarConfirmacion.value = true
}

const cerrarConfirmacion = () => {
  mostrarConfirmacion.value = false
  usuarioAEliminar.value = null
}

const ejecutarEliminacion = async () => {
  if (!usuarioAEliminar.value) return
  
  try {
    await api.delete(`/usuarios/${usuarioAEliminar.value.id}`)
    await cargarUsuarios()
    alert('✅ Usuario eliminado correctamente')
    cerrarConfirmacion()
  } catch (error) {
    const errorMsg = error.response?.data?.error || error.message
    alert('❌ Error al eliminar: ' + errorMsg)
    cerrarConfirmacion()
  }
}

onMounted(() => {
  cargarUsuarios()
  cargarAreas()
})
</script>

<style scoped>
.container {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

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
  transition: opacity 0.3s;
}

.btn-eliminar:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.role-admin { color: #e53e3e; font-weight: bold; }
.role-supervisor { color: #dd6b20; font-weight: bold; }
.role-tecnico { color: #2b6cb0; font-weight: bold; }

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

.activo { color: #38a169; font-weight: bold; }
.inactivo { color: #e53e3e; font-weight: bold; }

.badge-mantenimientos {
  display: inline-block;
  background: #e2e8f0;
  padding: 2px 10px;
  border-radius: 20px;
  font-size: 12px;
  color: #4a5568;
}

.sin-datos {
  padding: 40px;
  text-align: center;
  color: #999;
}

.area-fija {
  padding: 10px;
  background: #f5f5f5;
  border-radius: 8px;
  border: 2px solid #e0e0e0;
}

.area-fija-texto {
  font-size: 16px;
  color: #333;
  display: block;
}

.area-fija-info {
  display: block;
  margin-top: 4px;
  color: #2a5298;
  font-size: 12px;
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
  max-height: 90vh;
  overflow-y: auto;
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

.form-group.checkbox {
  display: flex;
  align-items: center;
}

.form-group.checkbox label {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: normal;
  cursor: pointer;
}

.form-group.checkbox input {
  width: auto;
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
  .acciones {
    flex-direction: column;
    gap: 4px;
  }
}
</style>
