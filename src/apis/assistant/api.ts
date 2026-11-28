import request from '@/apis/common/request'
import { EventSourceParserStream } from 'eventsource-parser/stream'

export interface ConversationSummary {
  id: string
  title: string
  created_at: string
  updated_at: string
}

export interface CandidateCard {
  id: string
  name: string
  position_title: string
  status: string
}

export interface AssistantMessage {
  plan_id?: string | null
  id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
  candidates?: CandidateCard[]
}

export type PlanStatus =
  | 'pending'
  | 'executing'
  | 'completed'
  | 'partial_failed'
  | 'cancelled'
  | 'expired'
  | 'needs_review'

export interface PlanAction {
  id: string
  kind: 'send_invitation' | 'schedule_interview'
  candidate_id: string
  candidate_name: string
  position_title: string
  interviewer_name?: string
  scheduled_time?: string
  target_status?: string
  recipient?: string
  subject?: string
  body?: string
  status: 'pending' | 'running' | 'succeeded' | 'failed' | 'uncertain' | 'skipped'
  result?: string
}

export interface ActionPlan {
  id: string
  conversation_id: string
  version: number
  status: PlanStatus
  created_at: string
  expires_at: string
  actions: PlanAction[]
}

export interface ConversationDetail extends ConversationSummary {
  is_processing?: boolean
  messages: AssistantMessage[]
  plans: ActionPlan[]
}

const conversationPath = (id: string) => `/assistant/conversations/${encodeURIComponent(id)}`
const planPath = (id: string) => `/assistant/plans/${encodeURIComponent(id)}`

export const listConversations = () =>
  request.get<{ conversations: ConversationSummary[] }>('/assistant/conversations')

export const createConversation = () =>
  request.post<{ conversation: ConversationDetail }>('/assistant/conversations', {})

export const getConversation = (id: string) =>
  request.get<{ conversation: ConversationDetail }>(conversationPath(id))

export const deleteConversation = (id: string) =>
  request.delete<{ result: string }>(conversationPath(id))

export const renameConversation = (id: string, title: string) =>
  request.patch<{ conversation: ConversationSummary }>(conversationPath(id), { title })

interface ReplyEventData {
  text?: string
  stage?: string
  conversation?: ConversationDetail
  status?: number
  detail?: string
}

export class AssistantStreamError extends Error {
  constructor(
    public status: number,
    detail: string,
  ) {
    super(detail)
  }
}

/** 发起一轮对话并读取 SSE，收到已持久化的会话后才报告完成。 */
export async function sendMessage(
  id: string,
  content: string,
  signal: AbortSignal,
  onText: (text: string) => void,
  onProgress: (stage: string) => void,
) {
  const stream = await request.post<ReadableStream<Uint8Array<ArrayBuffer>>>(
    `${conversationPath(id)}/messages`,
    { content },
    {
      adapter: 'fetch',
      responseType: 'stream',
      headers: { Accept: 'text/event-stream' },
      signal,
    },
  )
  // step1 : 增量解码 UTF-8，再按 SSE 边界组装事件；注释心跳由解析器忽略。
  const reader = stream
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(new EventSourceParserStream())
    .getReader()
  const invalid = '回复数据不完整，请刷新对话核对结果。'
  try {
    // step2 : 正文和进度即时展示，连接提前关闭时交由页面重新核对会话。
    while (true) {
      const { done, value } = await reader.read()
      if (done) throw new Error('回复连接已中断，请刷新对话核对结果。')
      let data: ReplyEventData
      try {
        data = JSON.parse(value.data)
      } catch {
        throw new Error(invalid)
      }
      if (!data || typeof data !== 'object') throw new Error(invalid)
      switch (value.event) {
        case 'progress':
          if (typeof data.stage !== 'string') throw new Error(invalid)
          onProgress(data.stage)
          break
        case 'delta':
          if (typeof data.text !== 'string') throw new Error(invalid)
          if (data.text) onText(data.text)
          break
        case 'reset':
          onText('')
          break
        case 'done':
          if (
            data.conversation?.id !== id ||
            !Array.isArray(data.conversation.messages) ||
            !Array.isArray(data.conversation.plans)
          )
            throw new Error(invalid)
          return data.conversation
        case 'error':
          if (typeof data.status !== 'number' || typeof data.detail !== 'string')
            throw new Error(invalid)
          throw new AssistantStreamError(data.status, data.detail)
      }
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

export const executePlan = (id: string, version: number) =>
  request.post<{ plan: ActionPlan }>(`${planPath(id)}/execute`, { version })

export const cancelPlan = (id: string, version: number) =>
  request.post<{ plan: ActionPlan }>(`${planPath(id)}/cancel`, { version })
