<template>
  <div>
    <Navbar />
    <div class="container">
      <h2>🔧 {{ authStore.isSeguridad ? 'Registro de Visita de Seguridad' : 'Registro de Mantenimiento' }}</h2>

      <form @submit.prevent="registrarMantenimiento" class="form-mantenimiento">
        <div class="form-group">
          <label>Activo (bodega / equipo) *</label>
          <div class="autocomplete-container">
            <input 
              type="text"
              v-model="busquedaActivo"
              @input="filtrarActivos"
              @focus="mostrarLista = true"
              @blur="cerrarLista"
              placeholder="🔍 Escriba para buscar un activo..."
              class="autocomplete-input"
              autocomplete="off"
            />
            <div v-if="mostrarLista && activosFiltrados.length > 0" class="autocomplete-list">
              <div 
                v-for="activo in activosFiltrados" 
                :key="activo.id"
                @mousedown="seleccionarActivo(activo)"
                class="autocomplete-item"
              >
                <strong>{{ activo.codigo }}</strong> - {{ activo.nombre }}
                <span class="activo-tipo">{{ activo.tipo }}</span>
              </div>
            </div>
          </div>
          <small v-if="activoSeleccionado" class="activo-seleccionado">
            ✅ Seleccionado: <strong>{{ activoSeleccionado.codigo }}</strong> - {{ activoSeleccionado.nombre }}
          </small>
        </div>

        <div class="form-group">
          <label>{{ authStore.isSeguridad ? 'Tipo de visita *' : 'Tipo de mantenimiento *' }}</label>
          <select v-model="form.tipo_mantenimiento" required>
            <option value="">Seleccione un tipo...</option>
            <option v-for="tipo in tiposPorArea" :key="tipo.id" :value="tipo.nombre">
              {{ tipo.nombre }} - {{ tipo.descripcion }}
            </option>
          </select>
        </div>

        <div class="form-group">
          <label>Observaciones</label>
          <textarea 
            v-model="form.observaciones" 
            :placeholder="authStore.isSeguridad ? 'Describa los hallazgos o novedades...' : 'Describa la actividad realizada...'"
            rows="4"
          ></textarea>
        </div>

        <div class="fotos-section">
          <label>📸 Fotos: {{ fotos.length }} de 10</label>

          <div v-if="modoPreview" class="camera-preview">
            <video ref="videoRef" autoplay playsinline muted class="video-preview"></video>
            <div class="camera-controls">
              <button @click="tomarFoto" type="button" class="btn-capturar">📸 Tomar foto</button>
              <button @click="cerrarCamara" type="button" class="btn-cerrar-camara">❌ Cerrar cámara</button>
            </div>
          </div>

          <button 
            v-if="!modoPreview && !modoConfirmacion && fotos.length < 10" 
            @click="abrirCamara" 
            type="button" 
            class="btn-abrir-camara"
          >
            📷 Abrir cámara
          </button>

          <div v-if="modoConfirmacion" class="confirmacion-foto">
            <h4>📷 ¿Confirmar esta foto?</h4>
            <img :src="fotoTemp" alt="Foto tomada" class="foto-confirmacion" />
            <div class="confirmacion-botones">
              <button @click="repetirFoto" type="button" class="btn-repetir">🔄 Repetir</button>
              <button @click="aceptarFoto" type="button" class="btn-aceptar">✅ Aceptar</button>
            </div>
          </div>

          <div class="fotos-preview">
            <div v-for="(foto, index) in fotos" :key="index" class="foto-item">
              <img :src="foto" alt="Evidencia" />
              <div class="foto-actions">
                <button @click="eliminarFoto(index)" type="button" class="btn-eliminar-foto">✕</button>
              </div>
              <span class="foto-numero">#{{ index + 1 }}</span>
            </div>
            <div v-if="fotos.length === 0 && !modoPreview && !modoConfirmacion" class="sin-fotos">
              <p>📷 No hay fotos aún</p>
            </div>
          </div>

          <div class="upload-alternative">
            <button @click="$refs.fileInput.click()" type="button" class="btn-subir">📁 Subir foto desde archivo</button>
            <input type="file" accept="image/*" @change="subirArchivo" ref="fileInput" style="display: none;" multiple />
          </div>
        </div>

        <div class="gps-info" v-if="ubicacion">
          <span>📍 Lat: {{ ubicacion.latitud }}, Lng: {{ ubicacion.longitud }}</span>
        </div>
        <div class="gps-info" v-else>
          <span>📍 Obteniendo ubicación...</span>
        </div>

        <button type="submit" :disabled="loading || fotos.length === 0 || !form.activo_id" class="btn-finalizar">
          {{ loading ? '⏳ Guardando...' : authStore.isSeguridad ? '✅ Finalizar visita' : '✅ Finalizar mantenimiento' }}
        </button>
      </form>

      <div v-if="mensajeExito" class="mensaje-exito">✅ {{ mensajeExito }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, computed } from 'vue'
import Navbar from '../components/Navbar.vue'
import api from '../services/api'
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()

const form = ref({
  activo_id: '',
  tipo_mantenimiento: '',
  observaciones: ''
})

const activos = ref([])
const busquedaActivo = ref('')
const mostrarLista = ref(false)
const activoSeleccionado = ref(null)

const fotos = ref([])
const MAX_FOTOS = 10 // - AGREGAR ESTA LINEA
const ubicacion = ref(null)
const loading = ref(false)
const mensajeExito = ref('')
const fileInput = ref(null)

const modoPreview = ref(false)
const modoConfirmacion = ref(false)
const fotoTemp = ref('')
const videoRef = ref(null)
let stream = null

const tiposPorArea = ref([])

const activosFiltrados = computed(() => {
  if (!busquedaActivo.value.trim()) {
    return activos.value
  }
  const busqueda = busquedaActivo.value.toLowerCase()
  return activos.value.filter(a => 
    a.codigo.toLowerCase().includes(busqueda) ||
    a.nombre.toLowerCase().includes(busqueda)
  )
})

const filtrarActivos = () => {
  mostrarLista.value = true
  if (activoSeleccionado.value) {
    const busqueda = busquedaActivo.value.toLowerCase()
    const coincide = activoSeleccionado.value.codigo.toLowerCase().includes(busqueda) ||
                     activoSeleccionado.value.nombre.toLowerCase().includes(busqueda)
    if (!coincide) {
      activoSeleccionado.value = null
      form.value.activo_id = ''
    }
  }
}

const seleccionarActivo = (activo) => {
  activoSeleccionado.value = activo
  form.value.activo_id = activo.id
  busquedaActivo.value = `${activo.codigo} - ${activo.nombre}`
  mostrarLista.value = false
}

const cerrarLista = () => {
  setTimeout(() => {
    mostrarLista.value = false
  }, 200)
}

const cargarActivos = async () => {
  try {
    const response = await api.get('/activos')
    activos.value = response.data
  } catch (error) {
    console.error('Error cargando activos:', error)
  }
}

const cargarTipos = async () => {
  try {
    const response = await api.get('/tipos-mantenimiento')
    tiposPorArea.value = response.data
  } catch (error) {
    console.error('Error cargando tipos:', error)
  }
}

// ============================================
// FUNCIONES DE LA CÁMARA (CORREGIDAS)
// ============================================

const abrirCamara = async () => {
  if (fotos.value.length >= MAX_FOTOS) {
    alert('Máximo ${MAX_FOTOS} fotos')
    return
  }

  // ✅ Limpiar cualquier stream anterior
  if (stream) {
    stream.getTracks().forEach(track => track.stop())
    stream = null
  }

  if (videoRef.value) {
    videoRef.value.srcObject = null
    videoRef.value.onloadedmetadata = null
  }

  modoPreview.value = true
  await nextTick()

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { 
        facingMode: 'environment',
        width: { ideal: 640 },
        height: { ideal: 480 }
      },
      audio: false
    })

    if (videoRef.value) {
      videoRef.value.srcObject = stream
      videoRef.value.onloadedmetadata = () => {
        videoRef.value.play()
      }
    }
  } catch (error) {
    console.error('Error al abrir cámara:', error)
    alert('Error al acceder a la cámara: ' + error.message)
    modoPreview.value = false
  }
}

const tomarFoto = () => {
  if (!videoRef.value) return

  const canvas = document.createElement('canvas')
  canvas.width = videoRef.value.videoWidth || 640
  canvas.height = videoRef.value.videoHeight || 480
  const context = canvas.getContext('2d')
  context.drawImage(videoRef.value, 0, 0, canvas.width, canvas.height)
  fotoTemp.value = canvas.toDataURL('image/jpeg', 0.9)

  // ✅ DETENER el stream completamente (no solo deshabilitar)
  if (stream) {
    stream.getTracks().forEach(track => {
      track.stop()
      track.enabled = false
    })
    stream = null
  }

  // ✅ Limpiar el video
  if (videoRef.value) {
    videoRef.value.srcObject = null
    videoRef.value.onloadedmetadata = null
  }

  modoPreview.value = false
  modoConfirmacion.value = true
}

const repetirFoto = () => {
  // 1. Detener el stream completamente
  if (stream) {
    stream.getTracks().forEach(track => {
      track.stop()
      track.enabled = false
    })
    stream = null
  }

  // 2. Limpiar el video
  if (videoRef.value) {
    videoRef.value.srcObject = null
    videoRef.value.onloadedmetadata = null
  }

  // 3. Limpiar la foto temporal
  fotoTemp.value = ''
  modoConfirmacion.value = false
  modoPreview.value = false

  // 4. Reabrir la cámara
  nextTick(() => {
    abrirCamara()
  })
}

const aceptarFoto = () => {
  if (fotos.value.length < MAX_FOTOS) {
    fotos.value.push(fotoTemp.value)
  }
  cerrarCamara()
}

const cerrarCamara = () => {
  if (stream) {
    stream.getTracks().forEach(track => track.stop())
    stream = null
  }
  if (videoRef.value) {
    videoRef.value.srcObject = null
    videoRef.value.onloadedmetadata = null
  }
  modoPreview.value = false
  modoConfirmacion.value = false
  fotoTemp.value = ''
}

const subirArchivo = (event) => {
  const files = event.target.files
  if (!files) return

  for (const file of files) {
    if (fotos.value.length >= MAX_FOTOS) {
      alert('Máximo ${MAX_FOTOS} fotos')
      break
    }
    const reader = new FileReader()
    reader.onload = (e) => fotos.value.push(e.target.result)
    reader.readAsDataURL(file)
  }
  event.target.value = ''
}

const eliminarFoto = (index) => {
  if (confirm('¿Eliminar esta foto?')) {
    fotos.value.splice(index, 1)
  }
}

const obtenerUbicacion = () => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        ubicacion.value = {
          latitud: position.coords.latitude,
          longitud: position.coords.longitude
        }
      },
      () => console.warn('No se pudo obtener la ubicación')
    )
  }
}

const registrarMantenimiento = async () => {
  if (fotos.value.length === 0) {
    alert('⚠️ Debes tomar al menos una foto')
    return
  }

  loading.value = true
  mensajeExito.value = ''

  try {
    const payload = {
      ...form.value,
      fotos_base64: fotos.value,
      latitud: ubicacion.value?.latitud || null,
      longitud: ubicacion.value?.longitud || null,
    }

    const response = await api.post('/mantenimiento', payload)
    mensajeExito.value = `✅ ${authStore.isSeguridad ? 'Visita' : 'Mantenimiento'} registrado con éxito (ID: ${response.data.mantenimiento_id})`
    form.value = { activo_id: '', tipo_mantenimiento: '', observaciones: '' }
    fotos.value = []
    busquedaActivo.value = ''
    activoSeleccionado.value = null
  } catch (error) {
    alert('❌ Error al registrar: ' + (error.response?.data?.error || error.message))
  } finally {
    loading.value = false
  }
}

onUnmounted(() => {
  cerrarCamara()
})

onMounted(() => {
  cargarActivos()
  cargarTipos()
  obtenerUbicacion()
})
</script>

<style scoped>
.container { max-width: 800px; margin: 0 auto; padding: 20px; }
.form-mantenimiento { background: white; padding: 30px; border-radius: 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }

.form-group { margin-bottom: 20px; }
.form-group label { display: block; font-weight: 600; margin-bottom: 5px; color: #333; }

.autocomplete-container { position: relative; }
.autocomplete-input {
  width: 100%;
  padding: 10px 12px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 16px;
  box-sizing: border-box;
  transition: border-color 0.3s;
}
.autocomplete-input:focus {
  border-color: #2a5298;
  outline: none;
}
.autocomplete-list {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: white;
  border: 1px solid #ddd;
  border-radius: 8px;
  max-height: 200px;
  overflow-y: auto;
  z-index: 1000;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}
.autocomplete-item {
  padding: 10px 12px;
  cursor: pointer;
  border-bottom: 1px solid #f0f0f0;
  transition: background 0.2s;
}
.autocomplete-item:hover { background: #e8edf5; }
.activo-tipo {
  display: inline-block;
  background: #e2e8f0;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  margin-left: 8px;
  color: #4a5568;
}
.activo-seleccionado {
  display: block;
  margin-top: 5px;
  color: #2a5298;
  font-size: 14px;
}

.form-group select, .form-group textarea {
  width: 100%;
  padding: 10px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 16px;
  box-sizing: border-box;
  font-family: inherit;
}
.form-group select:focus, .form-group textarea:focus {
  border-color: #2a5298;
  outline: none;
}

.fotos-section { margin: 20px 0; }
.fotos-section label { display: block; font-weight: 600; margin-bottom: 10px; color: #333; }

.camera-preview { background: #000; border-radius: 12px; overflow: hidden; margin: 10px 0; }
.video-preview { width: 100%; max-height: 400px; object-fit: cover; background: #1a1a1a; display: block; }
.camera-controls { display: flex; gap: 10px; padding: 15px; background: rgba(0,0,0,0.8); justify-content: center; flex-wrap: wrap; }
.btn-capturar { background: #2a5298; color: white; border: none; padding: 12px 30px; border-radius: 30px; font-size: 18px; font-weight: 600; cursor: pointer; }
.btn-cerrar-camara { background: #e53e3e; color: white; border: none; padding: 12px 20px; border-radius: 30px; font-size: 16px; cursor: pointer; }

.btn-abrir-camara {
  width: 100%;
  padding: 15px;
  background: #2a5298;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
  margin: 10px 0;
}
.btn-abrir-camara:hover { background: #1e3c72; }

.confirmacion-foto { background: #f8f9fa; border-radius: 12px; padding: 20px; margin: 10px 0; text-align: center; }
.confirmacion-foto h4 { margin-bottom: 15px; color: #333; }
.foto-confirmacion { max-width: 100%; max-height: 400px; border-radius: 8px; border: 2px solid #ddd; }
.confirmacion-botones { display: flex; gap: 15px; justify-content: center; margin-top: 15px; }
.btn-repetir { background: #ffc107; color: #333; border: none; padding: 10px 25px; border-radius: 30px; font-size: 16px; font-weight: 600; cursor: pointer; }
.btn-aceptar { background: #28a745; color: white; border: none; padding: 10px 25px; border-radius: 30px; font-size: 16px; font-weight: 600; cursor: pointer; }

.fotos-preview { display: flex; flex-wrap: wrap; gap: 10px; margin: 10px 0; min-height: 80px; }
.foto-item { position: relative; width: 120px; height: 120px; border-radius: 8px; overflow: hidden; border: 2px solid #e0e0e0; flex-shrink: 0; }
.foto-item img { width: 100%; height: 100%; object-fit: cover; }
.foto-actions { position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.3s; }
.foto-item:hover .foto-actions { opacity: 1; }
.btn-eliminar-foto { background: #e53e3e; color: white; border: none; border-radius: 50%; width: 36px; height: 36px; font-size: 18px; cursor: pointer; }
.foto-numero { position: absolute; bottom: 5px; right: 5px; background: rgba(0,0,0,0.7); color: white; padding: 2px 8px; border-radius: 10px; font-size: 11px; }

.sin-fotos { width: 100%; padding: 30px; text-align: center; color: #999; border: 2px dashed #ddd; border-radius: 8px; }

.upload-alternative { margin: 10px 0; }
.btn-subir { padding: 10px 20px; background: #48bb78; color: white; border: none; border-radius: 8px; cursor: pointer; font-size: 16px; }
.btn-subir:hover { background: #38a169; }

.gps-info { background: #e8f4fd; padding: 10px; border-radius: 8px; margin: 10px 0; font-size: 14px; color: #1e3c72; }

.btn-finalizar {
  width: 100%;
  padding: 15px;
  background: #2a5298;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
  margin-top: 10px;
}
.btn-finalizar:hover:not(:disabled) { background: #1e3c72; }
.btn-finalizar:disabled { opacity: 0.6; cursor: not-allowed; }

.mensaje-exito { margin-top: 20px; padding: 15px; background: #d4edda; color: #155724; border: 1px solid #c3e6cb; border-radius: 8px; text-align: center; font-weight: 500; }
small { color: #666; font-size: 13px; display: block; margin-top: 5px; }
</style>
