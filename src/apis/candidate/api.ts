import httpRequest from '@/apis/common/request'
import { type Position } from '@/apis/position/api'
import type { User } from '@/stores/user/store'

// 状态值与后端招聘流程保持一致。
export enum CandidateStatusEnum {
  APPLICATION = '已投递',
  SCREENING_FAILED = '初筛未通过',
  SCREENING_PASSED = '初筛通过',
  WAITING_FOR_INTERVIEW = '待面试',
  REFUSED_INTERVIEW = '拒绝面试',
  INTERVIEW_PASSED = '面试通过',
  INTERVIEW_REJECTED = '面试未通过',
  HIRED = '已入职',
  REJECTED = '已拒绝',
}

export interface Resume {
  id: string
  file_path: string
  uploader: User | null
}

export interface ResumeUploadResponse {
  resume: Resume
}

export interface ResumeParseTaskResponse {
  task_id: string
}

export interface ResumeOCRResult {
  highest_education?: string | null
  extraction_warnings?: string[]
  name?: string | null
  gender?: string | null
  birthday?: string | null
  email?: string | null
  phone_number?: string | null
  work_experience?: string | null
  project_experience?: string | null
  education_experience?: string | null
  self_evaluation?: string | null
  other_information?: string | null
  skills?: string | null
}

export interface ResumeParseTaskInfoResponse {
  task_id: string
  resume_id: string
  deadline: string
  status: 'running' | 'done' | 'failed'
  result?: ResumeOCRResult | null
  error?: string | null
}

export interface Candidate {
  can_manage: boolean
  allowed_statuses: CandidateStatusEnum[]
  highest_education?: string | null
  id: string
  name: string
  email: string
  gender?: string | null
  birthday?: string | null
  phone_number?: string | null
  work_experience?: string | null
  project_experience?: string | null
  education_experience?: string | null
  self_evaluation?: string | null
  other_information?: string | null
  skills?: string | null
  status?: CandidateStatusEnum | string | null
  screened_by_id: string | null
  screened_at: string | null
  creator: User | null
  position: Position
  resume: Resume
  interviews: {
    interviewer_id: string
    interviewer: { id: string; realname: string; username: string } | null
    scheduled_time: string | null
    updated_at?: string | null
    automation_state?: string | null
    result: 'PENDING' | 'PASSED' | 'FAILED' | null
    feedback: string | null
  } | null
}

export interface CandidateListResponse {
  candidates: Candidate[]
  total: number
}

export interface CandidateCreateData {
  submission_id?: string
  highest_education?: string | null
  name: string
  email: string
  gender?: string | null
  birthday?: string | null
  phone_number?: string | null
  work_experience?: string | null
  project_experience?: string | null
  education_experience?: string | null
  self_evaluation?: string | null
  other_information?: string | null
  skills?: string | null
  position_id: string
  resume_id: string
}

export interface CandidateStatusUpdateData {
  status: CandidateStatusEnum
  scheduled_time?: string | null
  feedback?: string | null
}

export interface CandidateProfileData {
  name: string
  gender: string
  birthday: string | null
  phone_number: string | null
}

export const updateCandidateProfile = (id: string, data: CandidateProfileData) =>
  httpRequest.patch(`/candidate/${id}/profile`, data)

export interface GetCandidatesParams {
  keyword?: string
  candidate_id?: string
  page?: number
  size?: number
  position_id?: string
  status?: CandidateStatusEnum
}

export interface CandidateAIScore {
  id: string
  work_experience_score: number
  technical_skills_score: number
  soft_skills_score: number
  educational_background_score: number
  project_experience_score: number
  overall_score: number
  summary: string
  strengths: string[]
  weaknesses: string[]
  candidate_id: string
}

export interface CandidateAIScoreResponse {
  ai_score: CandidateAIScore
  recommended_pass: boolean
  score_threshold: number
  requires_hr_confirmation: boolean
}

export const uploadResume = (file: File): Promise<ResumeUploadResponse> => {
  const formData = new FormData()
  formData.append('file', file)
  return httpRequest.post<ResumeUploadResponse>('/candidate/resume/upload', formData)
}

export const parseResume = (resumeId: string): Promise<ResumeParseTaskResponse> => {
  return httpRequest.post<ResumeParseTaskResponse>('/candidate/resume/parse', {
    resume_id: resumeId,
  })
}

export const getResumeParseTaskStatus = (
  taskId: string,
  signal?: AbortSignal,
): Promise<ResumeParseTaskInfoResponse> => {
  return httpRequest.get<ResumeParseTaskInfoResponse>(
    `/candidate/resume/parse/${taskId}`,
    undefined,
    { signal },
  )
}

export const createCandidate = (data: CandidateCreateData) => {
  return httpRequest.post('/candidate/create', data)
}

export const getCandidates = (params: GetCandidatesParams) => {
  return httpRequest.get<CandidateListResponse>('/candidate/list', params)
}

export const updateCandidateStatus = (candidateId: string, data: CandidateStatusUpdateData) => {
  return httpRequest.patch<{
    result: string
    invitation_message?: string
    cancellation_message?: string
  }>(`/candidate/${candidateId}/status`, data)
}

export type NotificationAction = 'resend' | 'verified_delivered' | 'verified_unsent'
export const recoverInterviewNotification = (
  id: string,
  action: NotificationAction,
  version: string,
) =>
  httpRequest.post<{ message: string }>(`/candidate/${id}/interview/notification`, {
    action,
    expected_version: version,
  })

export type CancellationAction = 'retry' | 'verified_cancelled'
export const recoverInterviewCancellation = (
  id: string,
  action: CancellationAction,
  version: string,
) =>
  httpRequest.post<{ message: string }>(`/candidate/${id}/interview/cancellation`, {
    action,
    expected_version: version,
  })

export interface ScoringStatus {
  state: 'pending' | 'running' | 'failed' | 'completed' | 'skipped'
  error: string | null
  can_retry: boolean
}

export const getScoringStatus = (id: string, signal: AbortSignal) =>
  httpRequest.get<ScoringStatus>(`/candidate/${id}/scoring`, undefined, { signal })

export const retryScoring = (id: string, signal: AbortSignal) =>
  httpRequest.post<ScoringStatus>(`/candidate/${id}/scoring/retry`, undefined, { signal })

export const getCandidateAiScore = (candidateId: string, signal?: AbortSignal) => {
  return httpRequest.get<CandidateAIScoreResponse>(
    '/candidate/ai-score',
    { candidate_id: candidateId },
    { signal },
  )
}

export const getResumeFile = (fileName: string, signal: AbortSignal) =>
  httpRequest.get<Blob>(`/media/${encodeURIComponent(fileName)}`, undefined, {
    responseType: 'blob',
    signal,
  })

export const getResumePreview = (fileName: string, signal: AbortSignal) =>
  httpRequest.get<Blob>(`/media/${encodeURIComponent(fileName)}/preview`, undefined, {
    responseType: 'blob',
    signal,
    timeout: Number(import.meta.env.VITE_RESUME_PREVIEW_TIMEOUT_MS),
  })
