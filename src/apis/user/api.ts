import request from '@/apis/common/request'
import { type User, type Department } from '@/stores/user/store'

export interface LoginData {
  email: string
  password: string
}

export interface RegisterData {
  email: string
  invite_code: string
  username: string
  realname: string
  password: string
}

export interface LoginResponse {
  access_token: string
  user: User
}

export interface ProfileUpdateData {
  username: string
  realname: string
  phone_number: string | null
}

export const getCurrentUser = () => request.get<User>('/user/me')

export const updateProfile = (data: ProfileUpdateData) => request.patch<User>('/user/me', data)

export const changePassword = (data: { old_password: string; new_password: string }) =>
  request.post<ResponseSchema>('/user/me/password', data)

export interface ResponseSchema {
  result: 'success' | 'fail'
}

export interface UserInviteSchema {
  email: string
  department_id: string | null
  is_hr?: boolean
  managed_department_ids?: string[]
}

export interface GetUserListParams {
  keyword?: string
  page: number
  size: number
  department_id?: string | null
}

export interface UserListResponse {
  users: User[] | null
  total: number
}

export interface DepartmentListResponse {
  departments: Department[] | null
}

export interface AssignDepartmentsSchema {
  hr_id: string
  department_ids: string[]
}

export interface HrListResponse {
  hrs: User[] | null
}

export function login(data: LoginData) {
  return request.post<LoginResponse>('/user/login', data)
}

export function register(data: RegisterData) {
  return request.post<ResponseSchema>('/user/register', data)
}

export const inviteUser = (data: UserInviteSchema) => {
  return request.post('/user/invite', data)
}

export const revokeHR = (userId: string) =>
  request.delete<ResponseSchema>(`/user/hr/${encodeURIComponent(userId)}/grant`)

export const grantHR = (userId: string, managedDepartmentIds: string[], initialPassword?: string) =>
  request.put<ResponseSchema>(`/user/hr/${encodeURIComponent(userId)}/grant`, {
    managed_department_ids: managedDepartmentIds,
    initial_password: initialPassword,
  })

export const getUserList = (params: GetUserListParams) => {
  return request.get<UserListResponse>('/user/list', params)
}

export const getAllDepartments = (employeeManagement = false) => {
  return request.get<DepartmentListResponse>(
    '/user/department/list',
    employeeManagement ? { employee_management: true } : undefined,
  )
}

export const getDingtalkAuthorizeUrl = () => {
  return request.get<{ authorize_url: string }>('/user/dingtalk/authorize', undefined, {
    withCredentials: true,
  })
}

export const getDingtalkStatus = () => {
  return request.get<{
    dingding_user: null | {
      nick: string
      union_id: string
    }
  }>('/user/dingtalk/account')
}

export const assignDepartments = (data: AssignDepartmentsSchema) => {
  return request.post('/user/assign/department', data)
}

export const getHRList = () => {
  return request.get<HrListResponse>('/user/hr/list')
}

export const createEmployeeEntry = (data: {
  email: string
  realname: string
  username: string
  department_id: string
  is_hiring_manager: boolean
  password: string
}) => request.post<ResponseSchema>('/user/employees', data)

export const getManagers = (params: GetUserListParams) =>
  request.get<UserListResponse>('/user/managers', params)

export const updateManagerAccount = (id: string, email: string, newPassword?: string) =>
  request.patch<ResponseSchema>(`/user/managers/${encodeURIComponent(id)}/account`, {
    email,
    new_password: newPassword,
  })

export const activateEmployee = (id: string, password: string) =>
  request.post<ResponseSchema>(`/user/employees/${encodeURIComponent(id)}/activate`, { password })
