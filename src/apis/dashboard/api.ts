import request from '@/apis/common/request'

export interface Latest7DaysCandidatesResponse {
  day: string
  count: number
}

export function getLatest7DaysCandidates() {
  return request.get<Array<Latest7DaysCandidatesResponse>>('/dashboard/candidate/7d')
}

export type TodoKind = 'positions' | 'candidates' | 'interviews'
export interface TodoItem {
  id: string
  title: string
  position: string
  department: string
  task: string
  time: string
}

export function getTodos(kind: TodoKind, page: number, size: number, signal: AbortSignal) {
  return request.get<{ items: TodoItem[]; total: number }>(
    '/dashboard/todos',
    { kind, page, size },
    { signal },
  )
}
