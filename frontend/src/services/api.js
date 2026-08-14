import axios from 'axios'

// Usar variable de entorno para HTTPS
const API_URL = import.meta.env.VITE_API_URL || 'https://10.2.101.62:8889/api'

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      localStorage.removeItem('area_id')
      localStorage.removeItem('area_nombre')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
