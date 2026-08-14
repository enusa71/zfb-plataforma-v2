<template>
  <div>
    <Navbar />
    <div class="dashboard-container">
      <h2>📊 Dashboard</h2>
      
      <div v-if="cargando" class="loading">⏳ Cargando datos...</div>
      
      <div v-else>
        <!-- Tarjetas de estadísticas -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">🔧</div>
            <div class="stat-info">
              <div class="stat-number">{{ stats.total_mantenimientos || 0 }}</div>
              <div class="stat-label">Total Mantenimientos</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📸</div>
            <div class="stat-info">
              <div class="stat-number">{{ stats.total_fotos || 0 }}</div>
              <div class="stat-label">Total Fotos</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">👷</div>
            <div class="stat-info">
              <div class="stat-number">{{ stats.tecnicos_activos || 0 }}</div>
              <div class="stat-label">Técnicos Activos</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🏗️</div>
            <div class="stat-info">
              <div class="stat-number">{{ stats.activos_atendidos || 0 }}</div>
              <div class="stat-label">Activos Atendidos</div>
            </div>
          </div>
        </div>

        <!-- Top Técnicos y Activos -->
        <div class="top-grid">
          <div class="top-section">
            <h3>👷 Top Técnicos</h3>
            <div v-if="stats.top_tecnicos && stats.top_tecnicos.length" class="top-list">
              <div v-for="(item, index) in stats.top_tecnicos" :key="index" class="top-item">
                <span class="top-number">{{ index + 1 }}</span>
                <span class="top-name">{{ item.nombre }}</span>
                <span class="top-count">{{ item.total }} mantenimientos</span>
              </div>
            </div>
            <div v-else class="empty-state">No hay datos</div>
          </div>
          <div class="top-section">
            <h3>🏗️ Top Activos</h3>
            <div v-if="stats.top_activos && stats.top_activos.length" class="top-list">
              <div v-for="(item, index) in stats.top_activos" :key="index" class="top-item">
                <span class="top-number">{{ index + 1 }}</span>
                <span class="top-name">{{ item.nombre }}</span>
                <span class="top-count">{{ item.total }} mantenimientos</span>
              </div>
            </div>
            <div v-else class="empty-state">No hay datos</div>
          </div>
        </div>

        <!-- Historial -->
        <div class="historial-section">
          <h3>📋 Historial de Mantenimientos</h3>
          
          <div class="filtros">
            <div class="filtro-grupo">
              <input 
                v-model="filtros.search" 
                @input="aplicarFiltros" 
                placeholder="🔍 Buscar por activo o técnico..." 
                class="filtro-busqueda"
              />
            </div>
            <div class="filtro-grupo">
              <input 
                v-model="filtros.tecnico" 
                @input="aplicarFiltros" 
                placeholder="👷 Buscar técnico..." 
                class="filtro-busqueda"
              />
            </div>
            <div class="filtro-grupo">
              <select v-model="filtros.tipo" @change="aplicarFiltros" class="filtro-select">
                <option value="">Todos los tipos</option>
                <option value="preventivo">Preventivo</option>
                <option value="correctivo">Correctivo</option>
                <option value="limpieza">Limpieza</option>
                <option value="inspeccion">Inspección</option>
              </select>
            </div>
            <div class="filtro-grupo">
              <input v-model="filtros.fecha_desde" @change="aplicarFiltros" type="date" class="filtro-fecha" />
            </div>
            <div class="filtro-grupo">
              <input v-model="filtros.fecha_hasta" @change="aplicarFiltros" type="date" class="filtro-fecha" />
            </div>
            <button @click="limpiarFiltros" class="btn-limpiar">🔄 Limpiar</button>
          </div>

          <div class="tabla-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Fecha</th>
                  <th>Activo</th>
                  <th>Técnico</th>
                  <th>Tipo</th>
                  <th>Observaciones</th>
                  <th>Fotos</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in mantenimientos" :key="item.id" @click="verDetalle(item.id)" style="cursor: pointer;">
                  <td>{{ item.id }}</td>
                  <td>{{ formatDate(item.fecha_registro) }}</td>
                  <td>{{ item.activo_codigo }} - {{ item.activo_nombre }}</td>
                  <td>{{ item.tecnico_nombre }}</td>
                  <td><span class="badge" :class="item.tipo_mantenimiento">{{ item.tipo_mantenimiento }}</span></td>
                  <td>{{ item.observaciones || '-' }}</td>
                  <td>
                    <span 
                      class="fotos-link" 
                      @click.stop="verDetalle(item.id)"
                      :class="{ 'no-fotos': item.total_fotos === 0 }"
                    >
                      📸 {{ item.total_fotos || 0 }}
                    </span>
                  </td>
                  <td><span class="estado" :class="item.estado || 'pendiente'">{{ item.estado || 'pendiente' }}</span></td>
                </tr>
              </tbody>
            </table>
            <div v-if="mantenimientos.length === 0" class="empty-state">📭 No hay mantenimientos que coincidan con los filtros</div>
          </div>
        </div>
      </div>
    </div>

    <!-- MODAL DE DETALLE DEL MANTENIMIENTO (SIN SELECCIÓN NI DESCARGA) -->
    <div v-if="modalDetalleVisible" class="modal" @click.self="cerrarDetalle">
      <div class="modal-content modal-detalle">
        <div class="modal-header">
          <h3>📋 Detalle del mantenimiento #{{ detalleMantenimiento?.id }}</h3>
          <button @click="cerrarDetalle" class="btn-cerrar-modal">✕</button>
        </div>
        <div class="modal-body" v-if="detalleMantenimiento">
          <div class="detalle-grid">
            <!-- Información del mantenimiento -->
            <div class="detalle-info">
              <h4>📋 Información del mantenimiento</h4>
              <table class="detalle-tabla">
                <tr>
                  <th>ID</th>
                  <td>{{ detalleMantenimiento.id }}</td>
                </tr>
                <tr>
                  <th>Fecha ejecución</th>
                  <td>{{ formatDate(detalleMantenimiento.fecha_registro) }}</td>
                </tr>
                <tr>
                  <th>Activo</th>
                  <td><strong>{{ detalleMantenimiento.activo_codigo }}</strong> - {{ detalleMantenimiento.activo_nombre }}</td>
                </tr>
                <tr>
                  <th>Ubicación</th>
                  <td>{{ detalleMantenimiento.ubicacion || 'No especificada' }}</td>
                </tr>
                <tr>
                  <th>Técnico</th>
                  <td>{{ detalleMantenimiento.tecnico_nombre }}</td>
                </tr>
                <tr>
                  <th>Tipo mantenimiento</th>
                  <td><span class="badge" :class="detalleMantenimiento.tipo_mantenimiento">{{ detalleMantenimiento.tipo_mantenimiento }}</span></td>
                </tr>
                <tr>
                  <th>Observaciones</th>
                  <td>{{ detalleMantenimiento.observaciones || '-' }}</td>
                </tr>
                <tr>
                  <th>Estado</th>
                  <td><span class="estado" :class="detalleMantenimiento.estado || 'pendiente'">{{ detalleMantenimiento.estado || 'pendiente' }}</span></td>
                </tr>
              </table>
            </div>

            <!-- Evidencias fotográficas (solo visualización) -->
            <div class="detalle-fotos">
              <h4>📸 Evidencias fotográficas ({{ fotosDetalle.length }})</h4>
              
              <div v-if="cargandoFotos" class="empty-state">⏳ Cargando fotos...</div>
              <div v-else-if="fotosDetalle.length === 0" class="empty-state">📭 No hay fotos</div>
              <div v-else class="fotos-grid-detalle">
                <div 
                  v-for="(foto, index) in fotosDetalle" 
                  :key="foto.id" 
                  class="foto-thumb-detalle"
                  @click="verFotoGrande(foto.url_s3)"
                >
                  <img :src="foto.url_s3" :alt="'Foto ' + (index + 1)" @error="handleImageError" />
                  <div class="foto-overlay">
                    <span class="foto-numero-overlay">#{{ index + 1 }}</span>
                    <span class="foto-zoom-hint">🔍 Click para ver grande</span>
                  </div>
                  <span class="foto-fecha-detalle">{{ formatDate(foto.created_at) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button @click="cerrarDetalle" class="btn-cerrar">Cerrar</button>
        </div>
      </div>
    </div>

    <!-- MODAL PARA VER FOTO EN GRANDE -->
    <div v-if="modalFotoGrandeVisible" class="modal modal-foto-grande" @click.self="cerrarFotoGrande">
      <div class="modal-content foto-grande-content">
        <div class="modal-header">
          <h3>📸 Foto</h3>
          <button @click="cerrarFotoGrande" class="btn-cerrar-modal">✕</button>
        </div>
        <div class="modal-body foto-grande-body">
          <img :src="fotoGrandeUrl" alt="Foto en grande" class="foto-grande-img" @error="handleImageError" />
        </div>
        <div class="modal-footer">
          <button @click="cerrarFotoGrande" class="btn-cerrar">Cerrar</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Navbar from '../components/Navbar.vue'
import api from '../services/api'

function debounce(fn, delay) {
  let timeoutId = null
  return function(...args) {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => {
      fn.apply(this, args)
    }, delay)
  }
}

const stats = ref({
  total_mantenimientos: 0,
  total_fotos: 0,
  tecnicos_activos: 0,
  activos_atendidos: 0,
  top_tecnicos: [],
  top_activos: []
})

const mantenimientos = ref([])
const totalRegistros = ref(0)
const cargando = ref(true)

const filtros = ref({
  search: '',
  tecnico: '',
  tipo: '',
  fecha_desde: '',
  fecha_hasta: ''
})

const modalDetalleVisible = ref(false)
const detalleMantenimiento = ref(null)
const fotosDetalle = ref([])
const cargandoFotos = ref(false)
const modalFotoGrandeVisible = ref(false)
const fotoGrandeUrl = ref('')

const formatDate = (date) => {
  if (!date) return '-'
  return new Date(date).toLocaleString('es-CO')
}

const handleImageError = (event) => {
  event.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%23999" stroke-width="2"%3E%3Crect x="3" y="3" width="18" height="18" rx="2"%3E%3C/rect%3E%3Ccircle cx="8.5" cy="8.5" r="1.5"%3E%3C/circle%3E%3Cpath d="M21 15l-5-5L5 21"%3E%3C/path%3E%3C/svg%3E'
}

const verFotoGrande = (url) => {
  fotoGrandeUrl.value = url
  modalFotoGrandeVisible.value = true
}

const cerrarFotoGrande = () => {
  modalFotoGrandeVisible.value = false
  fotoGrandeUrl.value = ''
}

const verDetalle = async (id) => {
  try {
    modalDetalleVisible.value = true
    cargandoFotos.value = true
    
    const response = await api.get(`/mantenimiento/${id}`)
    detalleMantenimiento.value = response.data
    
    const fotosResponse = await api.get(`/dashboard/fotos/${id}`)
    fotosDetalle.value = fotosResponse.data || []
    
  } catch (error) {
    console.error('Error cargando detalle:', error)
    alert('Error al cargar el detalle del mantenimiento')
  } finally {
    cargandoFotos.value = false
  }
}

const cerrarDetalle = () => {
  modalDetalleVisible.value = false
  detalleMantenimiento.value = null
  fotosDetalle.value = []
}

const aplicarFiltros = debounce(async () => {
  try {
    const params = new URLSearchParams()
    if (filtros.value.search) params.append('search', filtros.value.search)
    if (filtros.value.tecnico) params.append('tecnico', filtros.value.tecnico)
    if (filtros.value.tipo) params.append('tipo', filtros.value.tipo)
    if (filtros.value.fecha_desde) params.append('fecha_desde', filtros.value.fecha_desde)
    if (filtros.value.fecha_hasta) params.append('fecha_hasta', filtros.value.fecha_hasta)
    
    const response = await api.get(`/dashboard/mantenimientos?${params}`)
    mantenimientos.value = response.data.data || []
    totalRegistros.value = response.data.total || 0
  } catch (error) {
    console.error('Error aplicando filtros:', error)
  }
}, 300)

const cargarDashboard = async () => {
  cargando.value = true
  try {
    const response = await api.get('/dashboard')
    stats.value = {
      total_mantenimientos: response.data.total_mantenimientos || 0,
      total_fotos: response.data.total_fotos || 0,
      tecnicos_activos: response.data.tecnicos_activos || 0,
      activos_atendidos: response.data.activos_atendidos || 0,
      top_tecnicos: response.data.top_tecnicos || [],
      top_activos: response.data.top_activos || []
    }
    await aplicarFiltros()
  } catch (error) {
    console.error('Error cargando dashboard:', error)
  } finally {
    cargando.value = false
  }
}

const limpiarFiltros = () => {
  filtros.value = { search: '', tecnico: '', tipo: '', fecha_desde: '', fecha_hasta: '' }
  aplicarFiltros()
}

onMounted(() => {
  cargarDashboard()
})
</script>

<style scoped>
.dashboard-container { padding: 20px; max-width: 1400px; margin: 0 auto; }
.loading { text-align: center; padding: 50px; font-size: 20px; color: #666; }

.stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin: 20px 0; }
.stat-card { background: white; padding: 20px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); display: flex; align-items: center; gap: 15px; }
.stat-icon { font-size: 32px; background: #e8edf5; padding: 12px; border-radius: 12px; }
.stat-number { font-size: 28px; font-weight: bold; color: #1e3c72; }
.stat-label { color: #666; font-size: 14px; }

.top-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 20px 0; }
.top-section { background: white; padding: 20px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
.top-list { margin-top: 10px; }
.top-item { display: flex; align-items: center; padding: 8px 0; border-bottom: 1px solid #eee; }
.top-number { background: #1e3c72; color: white; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold; margin-right: 10px; }
.top-name { flex: 1; }
.top-count { color: #666; font-size: 14px; }

.historial-section { background: white; padding: 20px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); margin-top: 20px; }

.filtros {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 15px 0;
  align-items: center;
}
.filtro-grupo {
  flex: 1;
  min-width: 150px;
}
.filtros input, .filtros select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
  box-sizing: border-box;
}
.filtro-busqueda { flex: 2; min-width: 200px; }
.filtro-select { flex: 1; min-width: 150px; }
.filtro-fecha { flex: 0.7; min-width: 120px; }

.btn-limpiar {
  background: #e2e8f0;
  color: #333;
  border: none;
  padding: 8px 20px;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
}
.btn-limpiar:hover { background: #cbd5e0; }

.tabla-container { overflow-x: auto; margin-top: 15px; }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
thead { background: #f7fafc; }
th { padding: 12px; text-align: left; font-weight: 600; color: #4a5568; border-bottom: 2px solid #e2e8f0; }
td { padding: 12px; border-bottom: 1px solid #e2e8f0; cursor: pointer; }
td:hover { background: #f7fafc; }

.badge { padding: 2px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; }
.badge.preventivo { background: #d4edda; color: #155724; }
.badge.correctivo { background: #f8d7da; color: #721c24; }
.badge.limpieza { background: #d1ecf1; color: #0c5460; }
.badge.inspeccion { background: #fff3cd; color: #856404; }

.estado { padding: 2px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; }
.estado.completado { background: #d4edda; color: #155724; }
.estado.pendiente { background: #fff3cd; color: #856404; }
.estado.procesado { background: #d1ecf1; color: #0c5460; }

.fotos-link { cursor: pointer; color: #2a5298; font-weight: 600; }
.fotos-link:hover { text-decoration: underline; }
.fotos-link.no-fotos { color: #999; cursor: not-allowed; }

.empty-state { padding: 40px; text-align: center; color: #999; }

/* Modal */
.modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0,0,0,0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}
.modal-content {
  background: white;
  border-radius: 12px;
  max-width: 900px;
  width: 95%;
  max-height: 90vh;
  overflow: hidden;
}
.modal-detalle .modal-body {
  max-height: 70vh;
  overflow-y: auto;
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  border-bottom: 1px solid #eee;
}
.modal-header h3 { margin: 0; color: #1e3c72; }
.btn-cerrar-modal {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #999;
}
.btn-cerrar-modal:hover { color: #333; }

.modal-footer {
  padding: 15px 20px;
  border-top: 1px solid #eee;
  text-align: right;
}
.btn-cerrar {
  padding: 8px 24px;
  background: #e2e8f0;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
}
.btn-cerrar:hover { background: #cbd5e0; }

.detalle-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  padding: 20px;
}
@media (max-width: 768px) {
  .detalle-grid {
    grid-template-columns: 1fr;
  }
}

.detalle-info h4, .detalle-fotos h4 {
  color: #1e3c72;
  margin-bottom: 10px;
}

.detalle-tabla {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}
.detalle-tabla tr { border-bottom: 1px solid #eee; }
.detalle-tabla th {
  text-align: left;
  font-weight: 600;
  color: #4a5568;
  padding: 8px 10px 8px 0;
  width: 35%;
}
.detalle-tabla td {
  padding: 8px 0 8px 10px;
}

.fotos-grid-detalle {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 15px;
  margin-top: 10px;
}
.foto-thumb-detalle {
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #eee;
  background: #f7fafc;
  cursor: pointer;
  transition: all 0.3s;
}
.foto-thumb-detalle:hover {
  transform: scale(1.02);
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}
.foto-thumb-detalle img {
  width: 100%;
  height: 120px;
  object-fit: cover;
  display: block;
}

.foto-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  background: rgba(0,0,0,0.3);
  opacity: 0;
  transition: opacity 0.3s;
}
.foto-thumb-detalle:hover .foto-overlay {
  opacity: 1;
}

.foto-numero-overlay {
  color: white;
  font-size: 14px;
  font-weight: bold;
  text-shadow: 0 0 10px rgba(0,0,0,0.8);
}
.foto-zoom-hint {
  color: rgba(255,255,255,0.8);
  font-size: 10px;
  background: rgba(0,0,0,0.5);
  padding: 2px 8px;
  border-radius: 10px;
  text-shadow: 0 0 10px rgba(0,0,0,0.8);
}

.foto-fecha-detalle {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 4px 8px;
  font-size: 11px;
  color: white;
  text-align: center;
  background: rgba(0,0,0,0.6);
}

/* Modal de foto en grande */
.modal-foto-grande .modal-content {
  max-width: 1000px;
  width: 95%;
}
.foto-grande-body {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  max-height: 75vh;
}
.foto-grande-img {
  max-width: 100%;
  max-height: 70vh;
  object-fit: contain;
  border-radius: 8px;
}

.modal-body::-webkit-scrollbar {
  width: 8px;
}
.modal-body::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}
.modal-body::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}
.modal-body::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>
