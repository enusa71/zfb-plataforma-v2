import { createRouter, createWebHistory } from 'vue-router'
import Login from '../views/Login.vue'
import Dashboard from '../views/Dashboard.vue'
import Usuarios from '../views/Usuarios.vue'
import Activos from '../views/Activos.vue'
import Mantenimiento from '../views/Mantenimiento.vue'
import RolesPermisos from '../views/RolesPermisos.vue'
import { useAuthStore } from '../stores/auth'

const routes = [
  {
    path: '/',
    redirect: '/dashboard'
  },
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: { public: true }
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: Dashboard,
    meta: { requiresAuth: true }
  },
  {
    path: '/usuarios',
    name: 'Usuarios',
    component: Usuarios,
    meta: { requiresAuth: true, requiresAdminOrSupervisor: true }
  },
  {
    path: '/activos',
    name: 'Activos',
    component: Activos,
    meta: { requiresAuth: true }
  },
  {
    path: '/mantenimiento',
    name: 'Mantenimiento',
    component: Mantenimiento,
    meta: { requiresAuth: true }
  },
  {
    path: '/roles-permisos',
    name: 'RolesPermisos',
    component: RolesPermisos,
    meta: { requiresAuth: true, requiresAdmin: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Guard de navegación
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()
  
  console.log('🔍 Navegando a:', to.path)
  console.log('🔍 Usuario rol:', authStore.user?.rol)
  console.log('🔍 isAdmin:', authStore.isAdmin)
  console.log('🔍 isSupervisor:', authStore.isSupervisor)
  
  // Si requiere autenticación y no está autenticado
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    console.log('❌ No autenticado, redirigiendo a login')
    return next('/login')
  }
  
  // Si requiere admin y no es admin
  if (to.meta.requiresAdmin && !authStore.isAdmin) {
    console.log('❌ No es admin, redirigiendo a dashboard')
    return next('/dashboard')
  }
  
  // Si requiere admin o supervisor
  if (to.meta.requiresAdminOrSupervisor) {
    if (!authStore.isAdmin && !authStore.isSupervisor) {
      console.log('❌ No es admin ni supervisor, redirigiendo a dashboard')
      return next('/dashboard')
    }
    console.log('✅ Admin o Supervisor, permitido')
  }
  
  // Si es página pública y está autenticado
  if (to.meta.public && authStore.isAuthenticated) {
    return next('/dashboard')
  }
  
  next()
})

export default router
