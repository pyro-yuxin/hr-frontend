import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user/store'
import { getCurrentUser } from '@/apis/user/api'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/careers/:id',
      name: 'career',
      component: () => import('@/pages/careers/index.vue'),
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/pages/login/index.vue'),
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/pages/register/index.vue'),
    },
    {
      path: '/',
      meta: { requiresAuth: true },
      component: () => import('@/components/layout/MainLayout.vue'),
      redirect: '/dashboard',
      children: [
        {
          path: 'dashboard',
          name: 'dashboard',
          component: () => import('@/pages/dashboard/index.vue'),
        },
        {
          path: 'todos',
          name: 'todos',
          component: () => import('@/pages/todos/index.vue'),
        },
        {
          path: 'assistant',
          name: 'assistant',
          meta: { recruitmentOnly: true },
          component: () => import('@/pages/assistant/index.vue'),
        },
        {
          path: 'positions',
          name: 'positions',
          component: () => import('@/pages/positions/index.vue'),
        },
        {
          path: 'candidates',
          name: 'candidates',
          component: () => import('@/pages/candidates/index.vue'),
        },
        {
          path: 'candidates/add',
          name: 'candidates-add',
          meta: { recruitmentOnly: true },
          component: () => import('@/pages/candidates/add.vue'),
        },
        {
          path: 'employees',
          name: 'employees',
          meta: { organizationOnly: true },
          component: () => import('@/pages/employees/index.vue'),
        },
        {
          path: 'departments',
          name: 'departments',
          meta: { organizationOnly: true },
          component: () => import('@/pages/departments/index.vue'),
        },
        {
          path: 'hr-management',
          name: 'hr-management',
          meta: { organizationOnly: true },
          component: () => import('@/pages/hr-management/index.vue'),
        },
        {
          path: 'managers',
          name: 'managers',
          meta: { superuserOnly: true },
          component: () => import('@/pages/managers/index.vue'),
        },
        {
          path: 'settings',
          name: 'settings',
          component: () => import('@/pages/settings/index.vue'),
        },
      ],
    },
  ],
})

router.beforeEach(async (to) => {
  const user = useUserStore()
  if (to.meta.requiresAuth && !user.isLoggedIn) return { name: 'login' }
  if (to.meta.organizationOnly || to.meta.superuserOnly) {
    const token = user.accessToken
    try {
      const current = await getCurrentUser()
      if (user.accessToken !== token) return false
      user.setUser(current)
    } catch {
      return { name: 'dashboard' }
    }
    if (to.meta.superuserOnly && !user.isSuperUser) return { name: 'dashboard' }
    if (!user.canManageOrganization) return { name: 'dashboard' }
  }
  if (to.meta.recruitmentOnly && !user.canManageRecruitment) return { name: 'candidates' }
})

export default router
