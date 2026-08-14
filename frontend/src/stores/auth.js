import { defineStore } from 'pinia'
import api from '../services/api'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || null,
    user: JSON.parse(localStorage.getItem('user') || 'null'),
    area_id: parseInt(localStorage.getItem('area_id')) || null,
    area_nombre: localStorage.getItem('area_nombre') || null
  }),
  
  getters: {
    isAuthenticated: (state) => !!state.token,
    
    isAdmin: (state) => state.user?.rol === 'admin',
    
    isSupervisor: (state) => state.user?.rol === 'supervisor',
    
    isTecnico: (state) => state.user?.rol === 'tecnico',
    
    // Admin o Supervisor pueden gestionar usuarios
    canManage: (state) => state.user?.rol === 'admin' || state.user?.rol === 'supervisor',
    
    // Solo Admin puede eliminar (cambiar a true para permitir supervisor)
    canDelete: (state) => state.user?.rol === 'admin' || state.user?.rol === 'supervisor',
    
    isMantenimiento: (state) => state.area_nombre === 'mantenimiento' || state.isAdmin,
    isSeguridad: (state) => state.area_nombre === 'seguridad' || state.isAdmin
  },
  
  actions: {
    async login(username, password) {
      try {
        const response = await api.post('/auth/login', { username, password })
        const { token, usuario } = response.data
        
        console.log('✅ Usuario logueado:', usuario)
        
        this.token = token
        this.user = usuario
        this.area_id = usuario.area_id
        this.area_nombre = usuario.area_nombre
        
        localStorage.setItem('token', token)
        localStorage.setItem('user', JSON.stringify(usuario))
        localStorage.setItem('area_id', String(usuario.area_id))
        localStorage.setItem('area_nombre', usuario.area_nombre || '')
        
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`
        
        return { success: true }
      } catch (error) {
        console.error('Error login:', error)
        return { 
          success: false, 
          error: error.response?.data?.error || 'Error de autenticación' 
        }
      }
    },
    
    logout() {
      this.token = null
      this.user = null
      this.area_id = null
      this.area_nombre = null
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      localStorage.removeItem('area_id')
      localStorage.removeItem('area_nombre')
      delete api.defaults.headers.common['Authorization']
    }
  }
})
