import httpRequest from '@/apis/common/request'

export interface DepartmentRecord {
  id: string
  name: string
  description: string | null
}

export interface DepartmentWriteData {
  name: string
  description: string | null
}

export const getDepartmentPage = (page: number, size: number) =>
  httpRequest.get<{ departments: DepartmentRecord[]; total: number }>('/department/list', {
    page,
    size,
  })

export const createDepartment = (data: DepartmentWriteData) =>
  httpRequest.post<DepartmentRecord>('/department', data)

export const updateDepartment = (id: string, data: DepartmentWriteData) =>
  httpRequest.patch<DepartmentRecord>(`/department/${id}`, data)

export const deleteDepartment = (id: string) =>
  httpRequest.delete<{ result: 'success' }>(`/department/${id}`)
