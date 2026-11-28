<template>
  <section class="workspace-page assistant-page" aria-label="招聘助手">
    <el-alert
      v-if="error"
      :title="error"
      type="error"
      show-icon
      :closable="false"
      class="page-error"
    />

    <div class="assistant-workspace" :class="{ 'history-closed': !historyOpen }">
      <aside class="conversation-panel" aria-label="对话列表">
        <div class="sidebar-tools">
          <el-button
            text
            :icon="historyOpen ? Fold : Expand"
            :aria-label="historyOpen ? '收起会话列表' : '展开会话列表'"
            :title="historyOpen ? '收起会话列表' : '展开会话列表'"
            :aria-expanded="historyOpen"
            aria-controls="assistant-history"
            @click="historyOpen = !historyOpen"
          />
          <el-button
            type="primary"
            :icon="Plus"
            aria-label="新建对话"
            title="新建对话"
            :loading="creating"
            :disabled="busy || listLoading"
            @click="startConversation"
          >
            <span class="new-label">新建对话</span>
          </el-button>
        </div>
        <div v-show="historyOpen" id="assistant-history" class="history">
          <div class="panel-heading">
            <span>我的对话</span>
          </div>
          <div v-loading="listLoading" class="conversation-list">
            <p v-if="!listLoading && !conversations.length" class="list-empty">暂无对话</p>
            <div
              v-for="item in conversations"
              :key="item.id"
              class="conversation-row"
              :class="{ selected: selectedId === item.id }"
            >
              <button
                type="button"
                class="conversation-item"
                :aria-current="selectedId === item.id ? 'true' : undefined"
                :disabled="busy"
                @click="openConversation(item.id)"
              >
                <span class="conversation-title" :title="item.title || '新对话'">{{
                  item.title || '新对话'
                }}</span>
                <time :datetime="item.updated_at" :title="formatDate(item.updated_at)">{{
                  shortDate(item.updated_at)
                }}</time>
              </button>
              <button
                type="button"
                class="rename-trigger"
                :aria-label="`重命名：${item.title}`"
                title="重命名"
                :disabled="busy || listLoading || detailLoading"
                @click="beginRename(item)"
              >
                <el-icon><EditPen /></el-icon>
              </button>
              <button
                type="button"
                class="rename-trigger delete-trigger"
                :aria-label="`删除：${item.title || '新对话'}`"
                title="删除对话"
                :disabled="busy || listLoading || detailLoading"
                @click="removeConversation(item)"
              >
                <el-icon><Delete /></el-icon>
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div v-loading="detailLoading" class="conversation-main">
        <template v-if="conversation">
          <div class="conversation-heading">
            <h2>{{ conversation.title || '新对话' }}</h2>
          </div>

          <div ref="messagePane" class="message-pane" aria-live="polite">
            <div v-if="!conversation.messages.length && !pendingQuestion" class="chat-empty">
              <BrandMark />
              <h3>从一个招聘需求开始</h3>
              <p>发信、安排面试或修改状态前，需要你确认。</p>
              <div class="example-prompts">
                <button
                  v-for="example in examples"
                  :key="example.role"
                  type="button"
                  :disabled="busy"
                  @click="draft = example.prompt"
                >
                  <el-icon :data-icon-tone="example.tone" aria-hidden="true"
                    ><component :is="example.icon"
                  /></el-icon>
                  <span
                    ><strong>{{ example.role }}</strong
                    >{{ example.prompt }}</span
                  >
                </button>
              </div>
            </div>

            <template v-for="entry in transcript" :key="entry.id">
              <ChatMessage v-if="'message' in entry" :message="entry.message" />
              <section v-else class="plans" aria-label="操作清单">
                <ActionPlanCard
                  :plan="entry.plan"
                  :can-execute="canExecute(entry.plan)"
                  :disabled="busy || hasExecutingPlan"
                  :operation="activePlanId === entry.plan.id ? planOperation : null"
                  @execute="processPlan(entry.plan, 'execute')"
                  @cancel="processPlan(entry.plan, 'cancel')"
                />
              </section>
            </template>
            <template v-if="pendingQuestion && pendingReply">
              <ChatMessage :message="pendingQuestion" />
              <ChatMessage :message="pendingReply">
                <template v-if="!partialReply" #progress>
                  <div class="reply-progress" role="status">
                    <span class="activity-dot" aria-hidden="true"></span>
                    {{ stage || '思考中' }}
                  </div>
                </template>
              </ChatMessage>
            </template>
          </div>

          <form class="composer" @submit.prevent="submitMessage">
            <el-input
              v-model="draft"
              type="textarea"
              :autosize="{ minRows: 2, maxRows: 6 }"
              :maxlength="4000"
              :disabled="busy || detailLoading || hasExecutingPlan"
              aria-label="招聘需求"
              placeholder="输入招聘需求…"
              @keydown="handleComposerKey"
            />
            <div class="composer-footer">
              <span>{{
                hasExecutingPlan ? '助手正在处理，完成后可继续对话。' : 'Ctrl / ⌘ + Enter 发送'
              }}</span>
              <el-button
                native-type="submit"
                type="primary"
                :icon="Promotion"
                :loading="sending"
                :disabled="busy || detailLoading || hasExecutingPlan || !draft.trim()"
                >发送</el-button
              >
            </div>
          </form>
        </template>
        <div v-else-if="!detailLoading" class="welcome-empty">
          <el-icon :size="32"><ChatDotRound /></el-icon>
          <h2>{{ selectedId ? '暂时无法加载对话' : '选择或新建对话' }}</h2>
          <p v-if="selectedId">请重新加载，或选择其他对话。</p>
          <el-button v-if="selectedId" :disabled="detailLoading" @click="refreshConversation"
            >重新加载</el-button
          >
        </div>
      </div>
    </div>
    <el-dialog
      v-model="renameOpen"
      title="重命名对话"
      width="min(420px, 92vw)"
      :show-close="!renaming"
      :close-on-click-modal="false"
      :close-on-press-escape="!renaming"
      @opened="focusRenameInput"
    >
      <form @submit.prevent="saveRename">
        <label class="rename-label" for="assistant-title">对话名称</label>
        <input
          id="assistant-title"
          ref="renameInput"
          v-model="newTitle"
          class="rename-input"
          maxlength="100"
          autocomplete="off"
          :disabled="renaming"
        />
        <p v-if="renameError" role="alert" class="rename-error">{{ renameError }}</p>
        <div class="rename-actions">
          <el-button :disabled="renaming" @click="renameOpen = false">取消</el-button>
          <el-button
            type="primary"
            native-type="submit"
            :loading="renaming"
            :disabled="!newTitle.trim()"
            >保存</el-button
          >
        </div>
      </form>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import BrandMark from '@/components/common/BrandMark.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import axios from 'axios'
import {
  Calendar,
  ChatDotRound,
  DataAnalysis,
  Delete,
  EditPen,
  Expand,
  Fold,
  Plus,
  Promotion,
  Search,
} from '@element-plus/icons-vue'
import { apiErrorMessage } from '@/apis/common/request'
import { confirmAction } from '@/utils/common/confirmAction'
import { formatBeijingTime as formatDate } from '@/utils/common/date'
import ActionPlanCard from './components/ActionPlanCard.vue'
import ChatMessage from './components/ChatMessage.vue'
import {
  cancelPlan,
  executePlan,
  createConversation,
  deleteConversation,
  getConversation,
  listConversations,
  renameConversation,
  sendMessage,
  AssistantStreamError,
  type AssistantMessage,
  type ActionPlan,
  type ConversationDetail,
  type ConversationSummary,
} from '@/apis/assistant/api'

const conversations = ref<ConversationSummary[]>([])
const narrowScreen = window.matchMedia('(max-width: 800px)')
const historyOpen = ref(!narrowScreen.matches)
function syncSidebar() {
  historyOpen.value = !narrowScreen.matches
}
const dayFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  month: '2-digit',
  day: '2-digit',
})
function shortDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : dayFormatter.format(date)
}
const conversation = ref<ConversationDetail | null>(null)
type TranscriptEntry = { id: string; message: AssistantMessage } | { id: string; plan: ActionPlan }
const transcript = computed(() => {
  const entries: TranscriptEntry[] = []
  const plans = new Map(conversation.value?.plans.map((plan) => [plan.id, plan]))
  // 清单跟随生成它的回复，避免下一轮回复完成后跳到旧清单上方。
  for (const message of conversation.value?.messages ?? []) {
    entries.push({ id: message.id, message })
    const plan = message.plan_id && plans.get(message.plan_id)
    if (plan) {
      entries.push({ id: plan.id, plan })
      plans.delete(plan.id)
    }
  }
  for (const plan of plans.values()) entries.push({ id: plan.id, plan })
  return entries
})
const selectedId = ref<string | null>(null)
const draft = ref('')
const drafts = new Map<string, string>()
const error = ref('')
const listLoading = ref(false)
const renameOpen = ref(false)
const renameInput = ref<HTMLInputElement | null>(null)
const renameId = ref('')
const newTitle = ref('')
const renameError = ref('')
const renaming = ref(false)
const deletingId = ref<string | null>(null)
const detailLoading = ref(false)
const creating = ref(false)
const sending = ref(false)
const pendingQuestion = ref<AssistantMessage | null>(null)
const partialReply = ref('')
let streamAbort: AbortController | undefined
let renderFrame = 0
const stage = ref('')
const pendingReply = computed<AssistantMessage | null>(
  () =>
    pendingQuestion.value && {
      id: 'pending-reply',
      role: 'assistant',
      content: partialReply.value,
      created_at: pendingQuestion.value.created_at,
    },
)
const activePlanId = ref<string | null>(null)
const planOperation = ref<'execute' | 'cancel' | null>(null)
const messagePane = ref<HTMLElement | null>(null)
const clock = ref(Date.now())
const busy = computed(
  () =>
    creating.value ||
    sending.value ||
    deletingId.value !== null ||
    renaming.value ||
    activePlanId.value !== null,
)
const hasExecutingPlan = computed(
  () =>
    !!conversation.value?.is_processing ||
    (conversation.value?.plans.some((plan) => plan.status === 'executing') ?? false),
)
const examples = [
  { role: '候选人检索', icon: Search, tone: 'blue', prompt: '查看我负责岗位当前待面试的候选人' },
  {
    role: '岗位匹配分析',
    icon: DataAnalysis,
    tone: 'violet',
    prompt: '比较后端开发岗筛选通过的候选人',
  },
  { role: '面试协调', icon: Calendar, tone: 'teal', prompt: '为筛选通过的候选人拟定下周面试邀请' },
]
let selectionVersion = 0
let disposed = false
let timer: ReturnType<typeof setInterval> | undefined
let needsSync = false
let syncing = false
let syncFailures = 0

/** 仅在执行中或请求结果待核实时轮询；隐藏页面暂停，网络失败退避并限制连续重试。 */
async function syncConversation() {
  const id = selectedId.value
  if (
    !id ||
    disposed ||
    document.hidden ||
    busy.value ||
    detailLoading.value ||
    syncing ||
    syncFailures >= 6
  )
    return
  if (!hasExecutingPlan.value && !needsSync) return
  const snapshot = conversation.value
  const version = selectionVersion
  syncing = true
  try {
    const result = await getConversation(id)
    if (
      disposed ||
      selectedId.value !== id ||
      selectionVersion !== version ||
      busy.value ||
      conversation.value !== snapshot
    )
      return
    conversation.value = result.conversation
    rememberSummary(result.conversation)
    needsSync = false
    syncFailures = 0
    error.value = ''
  } catch (cause) {
    if (disposed || selectedId.value !== id || selectionVersion !== version) return
    syncFailures += 1
    if (isAccessError(cause)) reportError(cause, '无法读取对话。')
    else if (syncFailures === 6) error.value = '暂时无法同步结果，请检查网络后重新打开该对话。'
  } finally {
    syncing = false
  }
}

function resumeSync() {
  syncFailures = 0
  if (selectedId.value) needsSync = true
  void syncConversation()
  void loadList()
}

const canExecute = (plan: ActionPlan) =>
  plan.status === 'pending' && new Date(plan.expires_at).getTime() > clock.value

function isAccessError(cause: unknown): boolean {
  if (cause instanceof AssistantStreamError) return [401, 403].includes(cause.status)
  return axios.isAxiosError(cause) && [401, 403].includes(cause.response?.status ?? 0)
}

function reportError(cause: unknown, fallback: string) {
  if (isAccessError(cause)) {
    ++selectionVersion
    detailLoading.value = false
    conversation.value = null
    conversations.value = []
    selectedId.value = null
    draft.value = ''
    drafts.clear()
    error.value = '当前账号无权访问招聘助手或登录已失效，请重新登录后再试。'
    return
  }
  error.value = apiErrorMessage(cause, fallback)
}

async function removeConversation(item: ConversationSummary) {
  if (busy.value || listLoading.value || detailLoading.value) return
  deletingId.value = item.id
  try {
    if (
      !(await confirmAction(
        '删除对话',
        `确定删除「${item.title || '新对话'}」吗？未确认的操作清单将取消。`,
        '删除对话',
      ))
    )
      return
    await deleteConversation(item.id)
    if (disposed) return
    conversations.value = conversations.value.filter((row) => row.id !== item.id)
    drafts.delete(item.id)
    if (selectedId.value === item.id) {
      ++selectionVersion
      selectedId.value = null
      conversation.value = null
      draft.value = ''
      pendingQuestion.value = null
      partialReply.value = ''
    }
    error.value = ''
  } catch (cause) {
    if (!disposed) reportError(cause, '删除对话失败，请重试。')
  } finally {
    deletingId.value = null
  }
}

function beginRename(item: ConversationSummary) {
  renameId.value = item.id
  newTitle.value = item.title
  renameError.value = ''
  renameOpen.value = true
}

function focusRenameInput() {
  renameInput.value?.focus()
  renameInput.value?.select()
}

async function saveRename() {
  const title = newTitle.value.trim()
  if (!title || renaming.value) return
  renaming.value = true
  renameError.value = ''
  try {
    const { conversation: summary } = await renameConversation(renameId.value, title)
    if (disposed) return
    rememberSummary(summary)
    if (conversation.value?.id === summary.id) Object.assign(conversation.value, summary)
    renameOpen.value = false
  } catch (cause) {
    if (disposed) return
    if (isAccessError(cause)) {
      renameOpen.value = false
      reportError(cause, '无法重命名对话')
    } else renameError.value = apiErrorMessage(cause, '保存名称失败，请重试')
  } finally {
    renaming.value = false
  }
}

function rememberSummary(detail: ConversationSummary) {
  const summary: ConversationSummary = {
    id: detail.id,
    title: detail.title,
    created_at: detail.created_at,
    updated_at: detail.updated_at,
  }
  conversations.value = [summary, ...conversations.value.filter((item) => item.id !== detail.id)]
}

async function scrollToLatest() {
  await nextTick()
  const pane = messagePane.value
  if (pane) pane.scrollTop = pane.scrollHeight
}

async function loadList() {
  if (listLoading.value || busy.value) return
  listLoading.value = true
  error.value = ''
  try {
    const result = await listConversations()
    if (!disposed) conversations.value = result.conversations
  } catch (cause) {
    if (!disposed) reportError(cause, '对话列表加载失败，请重试。')
  } finally {
    if (!disposed) listLoading.value = false
  }
}

async function openConversation(id: string, preserveDraft = false) {
  if (busy.value) return
  if (narrowScreen.matches) historyOpen.value = false
  if (selectedId.value && !preserveDraft) drafts.set(selectedId.value, draft.value)
  // 切换对话后忽略旧请求，避免迟到的响应覆盖当前页面。
  const version = ++selectionVersion
  selectedId.value = id
  needsSync = false
  syncFailures = 0
  conversation.value = null
  if (!preserveDraft) draft.value = drafts.get(id) ?? ''
  error.value = ''
  detailLoading.value = true
  try {
    const result = await getConversation(id)
    if (disposed || version !== selectionVersion) return
    conversation.value = result.conversation
    await scrollToLatest()
  } catch (cause) {
    if (!disposed && version === selectionVersion) reportError(cause, '对话加载失败，请重试。')
  } finally {
    if (!disposed && version === selectionVersion) detailLoading.value = false
  }
}

async function refreshConversation() {
  if (selectedId.value) await openConversation(selectedId.value, true)
}

async function startConversation() {
  if (busy.value || listLoading.value) return
  if (selectedId.value) drafts.set(selectedId.value, draft.value)
  ++selectionVersion
  detailLoading.value = false
  creating.value = true
  error.value = ''
  try {
    const result = await createConversation()
    if (disposed) return
    conversation.value = result.conversation
    selectedId.value = result.conversation.id
    if (narrowScreen.matches) historyOpen.value = false
    draft.value = ''
    rememberSummary(result.conversation)
  } catch (cause) {
    if (!disposed) reportError(cause, '新建对话失败，请重试。')
  } finally {
    if (!disposed) creating.value = false
  }
}

async function submitMessage() {
  const id = conversation.value?.id
  const content = draft.value.trim()
  if (!id || !content || busy.value || detailLoading.value || hasExecutingPlan.value) return
  sending.value = true
  error.value = ''
  pendingQuestion.value = {
    id: 'pending-question',
    role: 'user',
    content,
    created_at: new Date().toISOString(),
  }
  draft.value = ''
  streamAbort = new AbortController()
  let text = ''
  void scrollToLatest()
  try {
    const result = await sendMessage(
      id,
      content,
      streamAbort.signal,
      (delta) => {
        text = delta ? text + delta : ''
        if (renderFrame || disposed) return
        // 同一帧内合并文本，避免每个 token 都重新解析 Markdown；阅读上文时保留滚动位置。
        renderFrame = requestAnimationFrame(() => {
          renderFrame = 0
          const pane = messagePane.value
          const follow = pane && pane.scrollHeight - pane.scrollTop - pane.clientHeight < 72
          partialReply.value = text
          if (follow) void scrollToLatest()
        })
      },
      (label) => {
        stage.value = label
      },
    )
    if (disposed || selectedId.value !== id) return
    conversation.value = result
    drafts.delete(id)
    rememberSummary(result)
  } catch (cause) {
    if (disposed || selectedId.value !== id) return
    draft.value = content
    needsSync = true
    syncFailures = 0
    reportError(cause, '本次请求未完成，输入已保留，正在核对对话结果。')
  } finally {
    cancelAnimationFrame(renderFrame)
    renderFrame = 0
    pendingQuestion.value = null
    partialReply.value = ''
    stage.value = ''
    streamAbort = undefined
    if (!disposed) sending.value = false
  }
}

function handleComposerKey(event: KeyboardEvent) {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.isComposing) {
    event.preventDefault()
    void submitMessage()
  }
}

/** 已收到服务器回执，刷新失败时仍保留刚收到的清单状态。 */
async function refreshPlanResult(id: string, operation: 'execute' | 'cancel') {
  try {
    const result = await getConversation(id)
    if (disposed || selectedId.value !== id) return
    conversation.value = result.conversation
    rememberSummary(result.conversation)
  } catch (cause) {
    if (disposed || selectedId.value !== id) return
    needsSync = true
    syncFailures = 0
    if (isAccessError(cause)) reportError(cause, '无法读取对话。')
    else error.value = `已收到${operation === 'execute' ? '执行' : '取消'}结果，正在同步对话。`
  }
}

/** 请求结果不明时先锁住本地执行按钮，再向服务器核对，避免重复执行。 */
async function recoverPlanResult(id: string, planId: string) {
  if (!conversation.value) return
  conversation.value.plans = conversation.value.plans.map((plan) =>
    plan.id === planId ? { ...plan, status: 'needs_review' } : plan,
  )
  try {
    const result = await getConversation(id)
    if (!disposed && selectedId.value === id) conversation.value = result.conversation
  } catch (cause) {
    if (!disposed && selectedId.value === id && isAccessError(cause)) {
      reportError(cause, '无法核对执行状态。')
    }
  }
}

async function processPlan(plan: ActionPlan, operation: 'execute' | 'cancel') {
  clock.value = Date.now()
  const id = selectedId.value
  if (!id || busy.value || !canExecute(plan) || hasExecutingPlan.value) return
  activePlanId.value = plan.id
  planOperation.value = operation
  error.value = ''
  try {
    if (operation === 'cancel') {
      if (
        !(await confirmAction(
          '取消操作清单',
          `取消后，这份包含 ${plan.actions.length} 项操作的清单将无法执行。`,
          '取消清单',
        ))
      )
        return
      if (disposed || selectedId.value !== id) return
    }
    const result = await (operation === 'execute'
      ? executePlan(plan.id, plan.version)
      : cancelPlan(plan.id, plan.version))
    if (disposed || selectedId.value !== id || !conversation.value) return
    conversation.value.plans = conversation.value.plans.map((item) =>
      item.id === plan.id ? result.plan : item,
    )
    await refreshPlanResult(id, operation)
  } catch (cause) {
    if (disposed || selectedId.value !== id) return
    needsSync = true
    syncFailures = 0
    reportError(
      cause,
      operation === 'execute' ? '正在核对执行结果，请等待状态更新。' : '正在核对取消结果，请等待状态更新。',
    )
    await recoverPlanResult(id, plan.id)
  } finally {
    if (!disposed) {
      activePlanId.value = null
      planOperation.value = null
    }
  }
}

onMounted(() => {
  narrowScreen.addEventListener('change', syncSidebar)
  void loadList()
  window.addEventListener('focus', resumeSync)
  window.addEventListener('online', resumeSync)
  timer = setInterval(() => {
    clock.value = Date.now()
    // 失败后每次间隔增加，最多每 30 秒尝试一次。
    if (Math.floor(clock.value / 5000) % (syncFailures + 1) === 0) void syncConversation()
  }, 5000)
})

onBeforeUnmount(() => {
  streamAbort?.abort()
  cancelAnimationFrame(renderFrame)
  window.removeEventListener('focus', resumeSync)
  window.removeEventListener('online', resumeSync)
  narrowScreen.removeEventListener('change', syncSidebar)
  disposed = true
  ++selectionVersion
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.assistant-page {
  --assistant-ink: var(--workspace-ink);
  --assistant-muted: var(--workspace-muted);
  --assistant-line: var(--workspace-border);
  --assistant-accent: var(--workspace-accent);
  color: var(--assistant-ink);
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 360px;
}
.panel-heading,
.conversation-heading,
.composer-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.page-error {
  margin-bottom: 16px;
}
.assistant-workspace {
  display: grid;
  grid-template-columns: 230px minmax(0, 1fr);
  flex: 1;
  min-height: 0;
  background: var(--workspace-surface);
  border: 1px solid var(--assistant-line);
  border-radius: var(--radius-panel);
  box-shadow: var(--shadow-panel);
  overflow: hidden;
}
.conversation-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--workspace-subtle);
  border-right: 1px solid var(--assistant-line);
  user-select: none;
  caret-color: transparent;
}
.assistant-workspace.history-closed {
  grid-template-columns: 52px minmax(0, 1fr);
}
.sidebar-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  padding: 12px 10px;
}
.sidebar-tools .el-button {
  margin: 0;
}
.history-closed .sidebar-tools {
  flex-direction: column;
  padding-inline: 6px;
}
.history-closed .sidebar-tools .el-button {
  width: 34px;
  padding: 0;
}
.history-closed .sidebar-tools :deep(.el-button--primary > span) {
  display: none;
}
.history {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.panel-heading {
  padding: 0 10px 2px 16px;
  color: var(--assistant-muted);
  font-size: 12px;
  font-weight: 600;
}
.conversation-list {
  min-height: 0;
  overflow-y: auto;
  padding: 8px;
}
.list-empty {
  color: var(--assistant-muted);
  font-size: 13px;
  line-height: 1.8;
  padding: 14px 8px;
}
.conversation-row {
  display: flex;
  align-items: center;
  margin-bottom: 2px;
  border-radius: 6px;
}
.conversation-row:hover,
.conversation-row.selected {
  background: var(--workspace-tint);
}
.conversation-item {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
  min-height: 34px;
  text-align: left;
  border: 0;
  border-radius: 6px;
  padding: 4px 8px;
  background: transparent;
  cursor: pointer;
}
.rename-trigger {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  margin-right: 3px;
  border: 0;
  border-radius: 5px;
  color: var(--assistant-muted);
  background: transparent;
  cursor: pointer;
  opacity: 0;
}
.conversation-row:hover .rename-trigger,
.conversation-row.selected .rename-trigger,
.conversation-row:focus-within .rename-trigger {
  opacity: 1;
}
.rename-trigger.delete-trigger:hover {
  color: var(--workspace-danger);
}
.rename-trigger:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}
.rename-trigger:hover {
  background: var(--workspace-surface);
  color: var(--workspace-ink);
}
.conversation-panel .conversation-item:focus,
.conversation-panel .rename-trigger:focus {
  outline: none;
}
.conversation-panel .conversation-item:focus-visible .conversation-title {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.conversation-panel .rename-trigger:focus-visible {
  box-shadow: inset 0 0 0 1px currentColor;
}
@media (hover: none) {
  .rename-trigger {
    opacity: 1;
  }
}
.assistant-page {
  caret-color: transparent;
}
.assistant-page :deep(textarea),
.assistant-page :deep(input),
.rename-input {
  caret-color: auto;
}
.rename-label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
}
.rename-input {
  width: 100%;
  padding: 9px 12px;
  border: 1px solid var(--workspace-border);
  border-radius: 6px;
}
.rename-error {
  margin-top: 8px;
  color: var(--workspace-danger);
}
.rename-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 20px;
}
.conversation-item:disabled {
  opacity: 0.6;
  cursor: wait;
}
.conversation-title {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 14px;
  font-weight: 500;
}
.conversation-item time {
  flex: none;
  font-size: 11px;
  color: var(--assistant-muted);
  font-variant-numeric: tabular-nums;
}
.conversation-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}
.conversation-heading {
  padding: 14px 22px;
  border-bottom: 1px solid var(--assistant-line);
}
.conversation-heading h2 {
  font-size: 15px;
  font-weight: 600;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.message-pane {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 28px 32px;
}
.chat-empty {
  margin: 28px auto;
  max-width: 530px;
}
.chat-empty > .el-icon,
.welcome-empty > .el-icon {
  color: var(--assistant-accent);
  background: var(--workspace-tint);
  padding: 12px;
  width: 56px;
  height: 56px;
  border-radius: 16px;
}
.chat-empty h3 {
  margin: 14px 0 10px;
  font-size: 21px;
  font-weight: 600;
}
.chat-empty p,
.welcome-empty p {
  color: var(--assistant-muted);
  font-size: 14px;
  line-height: 1.9;
}
.example-prompts {
  display: grid;
  gap: 8px;
  margin-top: 22px;
}
.example-prompts button {
  padding: 12px 14px;
  border: 1px solid var(--assistant-line);
  border-radius: 6px;
  text-align: left;
  background: var(--workspace-surface);
  font-size: 13px;
  color: var(--workspace-text);
  cursor: pointer;
}
.example-prompts button:hover {
  border-color: var(--workspace-accent);
  background: var(--workspace-tint);
}
.reply-progress {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  margin-left: 5px;
  border-left: 2px solid var(--assistant-line);
  padding: 4px 12px;
  color: var(--assistant-muted);
  font-size: 13px;
}
.activity-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
@media (prefers-reduced-motion: no-preference) {
  .activity-dot {
    animation: breathe 1.5s ease-in-out infinite alternate;
  }
  @keyframes breathe {
    to {
      opacity: 0.35;
    }
  }
}
.plans {
  display: grid;
  gap: 20px;
  max-width: 760px;
  margin: 0 auto 24px;
}
.composer {
  width: min(760px, calc(100% - 40px));
  align-self: center;
  margin: 8px 0 18px;
  padding: 12px 14px;
  border: 1px solid var(--assistant-line);
  border-radius: 14px;
  box-shadow: var(--shadow-panel);
}
.composer :deep(.el-textarea__inner) {
  box-shadow: none;
  padding: 2px 2px 16px;
  resize: none;
}
.composer-footer {
  margin-top: 4px;
}
.composer-footer > span {
  color: var(--assistant-muted);
  font-size: 11px;
  line-height: 1.6;
}
.welcome-empty {
  margin: auto;
  padding: 40px 28px;
  text-align: center;
}
.welcome-empty h2 {
  font-size: 22px;
  font-weight: 600;
  margin: 18px 0 8px;
}
.welcome-empty .el-button {
  margin-top: 14px;
}
button:focus-visible,
a:focus-visible {
  outline: 2px solid var(--assistant-accent);
  outline-offset: 3px;
}
@media (max-width: 1100px) {
  .assistant-workspace {
    grid-template-columns: 190px minmax(0, 1fr);
  }
  .message-pane {
    padding: 18px;
  }
  .composer,
  .conversation-heading {
    padding-left: 16px;
    padding-right: 16px;
  }
}
@media (max-width: 800px) {
  .assistant-workspace,
  .assistant-workspace.history-closed {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }
  .assistant-workspace.history-closed {
    grid-template-rows: auto minmax(0, 1fr);
  }
  .assistant-workspace:not(.history-closed) .conversation-main {
    display: none;
  }
  .conversation-panel {
    border-right: 0;
    border-bottom: 1px solid var(--assistant-line);
  }
  .sidebar-tools,
  .history-closed .sidebar-tools {
    flex-direction: row;
    padding: 6px 10px;
  }
  .history-closed .sidebar-tools .el-button {
    width: auto;
    padding-inline: 10px;
  }
  .history-closed .sidebar-tools :deep(.el-button--primary > span) {
    display: inline-flex;
  }
  .conversation-item {
    min-height: 40px;
  }
  .conversation-heading {
    padding: 7px 12px;
  }
  .message-pane {
    padding: 18px 14px;
  }
  .composer {
    width: calc(100% - 16px);
    padding: 8px;
    margin-bottom: 8px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .is-loading {
    animation: none !important;
  }
}

.example-prompts button {
  display: flex;
  align-items: center;
  gap: 14px;
}
.example-prompts button .el-icon {
  color: var(--icon-fg);
  font-size: 18px;
}
.example-prompts button strong {
  display: block;
  color: var(--workspace-ink);
}
.example-prompts button span {
  color: var(--workspace-muted);
  line-height: 1.7;
}
.composer:focus-within {
  border-color: var(--workspace-accent);
}
</style>
