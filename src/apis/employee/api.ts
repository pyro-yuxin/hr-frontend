import httpRequest from '@/apis/common/request'
import type { User } from '@/stores/user/store'

export interface EmployeeProfile {
  username: string
  realname: string
  phone_number: string | null
  department_id: string
  is_hiring_manager: boolean
}

export const updateEmployee = (id: string, data: Partial<EmployeeProfile>) =>
  httpRequest.patch<User>(`/user/${id}/profile`, data)

export const updateEmployeeStatus = (userId: string, status: User['status']) =>
  httpRequest.patch('/user/status/update', { user_id: userId, status })

export const deleteEmployee = (id: string) => httpRequest.delete(`/user/${id}`)
