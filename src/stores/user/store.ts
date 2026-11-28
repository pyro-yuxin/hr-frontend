import { defineStore } from 'pinia'

export interface Department {
  id: string
  name: string
  description?: string | null
}

export function departmentManagerLabel(department?: Department | null): string {
  return (department?.name.trim() || '部门') + '负责人'
}

export interface User {
  id: string
  username: string
  email: string
  phone_number: string | null
  realname: string
  department: Department | null
  status: 'ACTIVE' | 'BLOCKED' | 'RESIGNED'
  is_superuser: boolean
  needs_initial_password?: boolean
  can_manage_employee_profiles?: boolean
  can_assign_department_heads?: boolean
  is_hr: boolean
  is_hiring_manager: boolean
  created_at: string
  managed_departments?: Department[] // HR负责的部门列表
}

export interface UserState {
  user: User | null
  accessToken: string | null
}

export function employeeRoles(user: User) {
  const roles: { label: string; type: 'primary' | 'warning' | 'info'; admin?: boolean }[] = []
  if (user.is_superuser) roles.push({ label: '超级管理员', type: 'primary', admin: true })
  if (user.is_hiring_manager)
    roles.push({ label: departmentManagerLabel(user.department), type: 'primary' })
  if (user.is_hr) roles.push({ label: 'HR', type: 'warning' })
  if (!roles.length) roles.push({ label: '普通员工', type: 'info' })
  return roles
}

export const useUserStore = defineStore('user', {
  state: (): UserState => {
    // 数据是存储在浏览器的localStorage中的，所以在初始化时需要从localStorage中读取数据
    const user = localStorage.getItem('user')
    const accessToken = localStorage.getItem('accessToken')
    return {
      user: user ? JSON.parse(user) : null,
      accessToken: accessToken || null,
    }
  },

  getters: {
    canManageOrganization(): boolean {
      return this.isSuperUser || !!this.user?.can_manage_employee_profiles
    },
    canAssignDepartmentHeads(): boolean {
      return this.isSuperUser || !!this.user?.can_assign_department_heads
    },
    isLoggedIn(): boolean {
      return !!this.accessToken
    },
    isHr(): boolean {
      return this.user?.is_hr || false
    },
    isSuperUser(): boolean {
      return this.user?.is_superuser || false
    },
    canManageRecruitment(): boolean {
      return this.isHr || this.isSuperUser
    },
    isHiringManager(): boolean {
      return this.user?.is_hiring_manager || false
    },
    canSubmitRecruitmentRequest(): boolean {
      return this.isHiringManager || this.isSuperUser
    },
  },

  actions: {
    setUser(user: User) {
      this.user = user
      localStorage.setItem('user', JSON.stringify(user))
    },

    login(user: User, accessToken: string) {
      this.setUser(user)
      this.accessToken = accessToken
      // 将用户信息和访问令牌保存到localStorage中
      localStorage.setItem('accessToken', accessToken)
    },

    logout() {
      this.user = null
      this.accessToken = null
      // 从localStorage中清除用户信息和访问令牌
      localStorage.removeItem('user')
      localStorage.removeItem('accessToken')
    },
  },
})
