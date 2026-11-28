import httpRequest from '@/apis/common/request'
import type { Department, User } from '@/stores/user/store'

export enum EducationEnum {
  DaZhuan = '大专',
  BenKe = '本科',
  ShuoShi = '硕士',
  BoShi = '博士',
  WeiZhi = '未知',
}

export interface Position {
  id: string
  title: string
  description: string | null
  requirements: string | null
  min_salary: number | null
  max_salary: number | null
  deadline: string | null
  recruitment_count: number
  education: EducationEnum
  work_year: number
  is_open: boolean
  publication_status: 'draft' | 'published'
  interviewer: User | null
  publisher: User | null
  department: Department
  creator: User
  created_at: string
  updated_at: string
}

export interface PositionCreateData {
  department_id?: string
  title: string
  description: string | null
  requirements: string | null
  min_salary: number | null
  max_salary: number | null
  deadline?: string | null
  recruitment_count?: number
  education?: EducationEnum
  work_year?: number
  interviewer_id: string
}

export interface GetPositionListParams {
  keyword?: string
  recruitment_status?: RecruitmentStatus
  position_id?: string
  page?: number
  size?: number
  department_id?: string
}

export type PositionUpdateData = Omit<PositionCreateData, 'department_id' | 'interviewer_id'> & {
  is_open?: boolean
}

export interface RecruitmentMember {
  id: string
  username: string
  realname: string
  is_hiring_manager: boolean
}

export const getRecruitmentMembers = (departmentId: string, query = '') =>
  httpRequest.get<{ members: RecruitmentMember[]; total: number }>('/position/members', {
    department_id: departmentId,
    query,
    page: 1,
    size: 30,
  })

export const publishPosition = (positionId: string) =>
  httpRequest.post<PositionCreateResponse>(`/position/${positionId}/publish`)

export const assignPositionStaffing = (positionId: string, data: { interviewer_id: string }) =>
  httpRequest.put<PositionCreateResponse>(`/position/${positionId}/staffing`, data)

export interface PositionCreateResponse {
  position: Position
}

export interface PositionListResponse {
  positions: PositionListItem[]
  total: number
}

export interface PositionListItem extends Position {
  recruitment_status: RecruitmentStatus
  can_manage: boolean
  can_edit: boolean
  can_assign: boolean
}

export type RecruitmentStatus = 'draft' | 'open' | 'closed' | 'expired'

/**
 * 创建职位
 * @param data
 * @returns
 */
export const createPosition = (data: PositionCreateData) => {
  return httpRequest.post<PositionCreateResponse>('/position/create', data)
}

/** 更新职位招聘条件；所属部门和发布人创建后不变。 */
export const updatePosition = (positionId: string, data: PositionUpdateData) => {
  return httpRequest.put<PositionCreateResponse>(`/position/${positionId}`, data)
}

/** 只修改招聘状态，保留服务器上最新的职位资料。 */
export const updatePositionStatus = (positionId: string, isOpen: boolean) => {
  return httpRequest.patch<PositionCreateResponse>(`/position/${positionId}/status`, {
    is_open: isOpen,
  })
}

/**
 * 获取职位列表
 * @param params
 * @returns
 */
export const getPositionList = (params: GetPositionListParams) => {
  return httpRequest.get<PositionListResponse>('/position/list', params)
}

/**
 * 删除职位
 * @param position_id
 * @returns
 */
export const deletePosition = (position_id: string) => {
  return httpRequest.delete(`/position/delete/${position_id}`)
}
