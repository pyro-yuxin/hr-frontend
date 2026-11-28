<template>
  <article class="plan-card">
    <header class="plan-heading">
      <div>
        <h3>
          操作清单 <span>· {{ plan.actions.length }} 项</span>
        </h3>
        <p>版本 {{ plan.version }} · {{ formatDate(plan.created_at) }}</p>
      </div>
      <el-tag :type="planTag">{{ planLabel }}</el-tag>
    </header>
    <p v-if="canExecute" class="plan-notice">
      请核对下面的对象、时间和邮件内容。点击确认后才会执行；清单有效至
      {{ formatDate(plan.expires_at) }}（北京时间）。
    </p>
    <p v-else-if="plan.status === 'executing'" class="plan-notice">
      正在执行已确认的清单，完成后将自动更新结果。
    </p>
    <p v-else-if="plan.status === 'needs_review'" class="plan-warning">
      部分操作的结果需要人工核对，请先检查邮件或日程，避免重复操作。
    </p>
    <p v-else-if="planLabel === '已过期'" class="plan-notice">
      这份清单已过期，请在对话中重新生成安排。
    </p>

    <ol class="action-list">
      <li v-for="(action, index) in plan.actions" :key="action.id" class="action-item">
        <div class="action-heading">
          <strong
            ><span class="action-number">{{ index + 1 }}</span
            >{{ actionLabel(action.kind) }} · {{ action.candidate_name }}</strong
          >
          <el-tag size="small" :type="actionTag(action.status)" effect="plain">{{
            actionStatusLabel(action.status)
          }}</el-tag>
        </div>
        <p class="action-description">{{ actionDescription(action.kind) }}</p>
        <dl class="action-details">
          <div>
            <dt>岗位</dt>
            <dd>{{ action.position_title }}</dd>
          </div>
          <div v-if="action.interviewer_name">
            <dt>面试官</dt>
            <dd>{{ action.interviewer_name }}</dd>
          </div>
          <div v-if="action.scheduled_time">
            <dt>面试时间</dt>
            <dd>{{ formatDate(action.scheduled_time) }}（北京时间）</dd>
          </div>
          <div v-if="action.target_status">
            <dt>目标状态</dt>
            <dd>{{ action.target_status }}</dd>
          </div>
          <div v-if="action.recipient">
            <dt>收件邮箱</dt>
            <dd>{{ action.recipient }}</dd>
          </div>
        </dl>
        <div v-if="action.subject || action.body" class="mail-preview">
          <div v-if="action.subject" class="mail-subject">{{ action.subject }}</div>
          <div v-if="action.body" class="mail-body">{{ action.body }}</div>
        </div>
        <p
          v-if="action.result"
          class="action-result"
          :class="{ 'result-error': ['failed', 'uncertain'].includes(action.status) }"
        >
          {{ action.result }}
        </p>
      </li>
    </ol>

    <footer v-if="canExecute" class="plan-footer">
      <el-button :loading="operation === 'cancel'" :disabled="disabled" @click="emit('cancel')"
        >取消清单</el-button
      >
      <el-button
        type="primary"
        :loading="operation === 'execute'"
        :disabled="disabled"
        @click="emit('execute')"
      >
        确认并执行 {{ plan.actions.length }} 项操作
      </el-button>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ActionPlan, PlanAction } from '@/apis/assistant/api'
import { formatBeijingTime as formatDate } from '@/utils/common/date'

// 此组件只展示清单和发出按钮事件，执行、取消及结果核对由父页面处理。
const props = defineProps<{
  plan: ActionPlan
  canExecute: boolean
  disabled: boolean
  operation: 'execute' | 'cancel' | null
}>()
const emit = defineEmits<{ execute: []; cancel: [] }>()

const planLabel = computed(() => {
  if (props.plan.status === 'pending' && !props.canExecute) return '已过期'
  return {
    pending: '待你确认',
    executing: '执行中',
    completed: '执行完成',
    partial_failed: '部分操作未完成',
    cancelled: '已取消',
    expired: '已过期',
    needs_review: '需要人工核对',
  }[props.plan.status]
})
const planTag = computed(() => {
  if (props.plan.status === 'completed') return 'success'
  if (['needs_review', 'partial_failed'].includes(props.plan.status)) return 'danger'
  return props.canExecute || props.plan.status === 'executing' ? 'warning' : 'info'
})
const actionLabel = (kind: PlanAction['kind']) =>
  ({
    send_invitation: '确认初筛并邀请',
    schedule_interview: '安排面试',
  })[kind] || '历史操作（已失效）'
const actionDescription = (kind: PlanAction['kind']) =>
  ({
    send_invitation: '由你确认初筛通过后发送协商邀请；候选人接受后再确认面试，不占用时段。',
    schedule_interview: '创建钉钉日程、将投递改为待面试，并发送下方确认邮件。',
  })[kind] || '这项历史操作已失效，请重新生成清单。'
const actionStatusLabel = (status: PlanAction['status']) =>
  ({
    pending: '未执行',
    running: '执行中',
    succeeded: '已完成',
    failed: '未完成',
    uncertain: '待核对',
    skipped: '已跳过',
  })[status]
function actionTag(status: PlanAction['status']) {
  if (status === 'succeeded') return 'success'
  if (status === 'failed' || status === 'uncertain') return 'danger'
  return status === 'running' ? 'warning' : 'info'
}
</script>

<style scoped>
.plan-heading,
.action-heading,
.plan-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.plan-heading p {
  margin: 0;
  color: var(--assistant-muted);
  font-size: 13px;
}
.plan-card {
  border: 1px solid var(--workspace-border);
  border-top: 3px solid var(--workspace-accent);
  border-radius: 6px;
  overflow: hidden;
}
.plan-heading {
  padding: 16px 18px 12px;
  align-items: flex-start;
}
.plan-heading h3 {
  font-size: 15px;
  margin: 0 0 7px;
  font-weight: 650;
}
.plan-heading h3 span {
  color: var(--assistant-muted);
  font-size: 13px;
  font-weight: 400;
}
.plan-notice,
.plan-warning {
  font-size: 12px;
  line-height: 1.8;
  margin: 0;
  padding: 0 18px 15px;
  color: var(--assistant-muted);
}
.plan-warning {
  color: var(--workspace-warning);
}
.action-list {
  list-style: none;
  margin: 0;
  padding: 0 18px;
}
.action-item {
  border-top: 1px solid var(--assistant-line);
  padding: 16px 0;
}
.action-heading {
  align-items: flex-start;
  font-size: 13px;
}
.action-heading > strong {
  display: flex;
  align-items: flex-start;
  font-weight: 600;
  gap: 8px;
}
.action-number {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  min-width: 20px;
  height: 20px;
  background: var(--workspace-tint);
  color: var(--workspace-accent);
  border-radius: 3px;
  font-size: 11px;
}
.action-description {
  margin: 10px 0 0;
  color: var(--assistant-muted);
  font-size: 12px;
  line-height: 1.8;
}
.action-details {
  font-size: 13px;
  line-height: 1.7;
  margin: 12px 0 0;
  display: grid;
  gap: 6px;
}
.action-details > div {
  display: grid;
  grid-template-columns: 70px minmax(0, 1fr);
  gap: 10px;
}
.action-details dt {
  color: var(--assistant-muted);
}
.action-details dd {
  margin: 0;
  overflow-wrap: anywhere;
}
.mail-preview {
  margin-top: 12px;
  border-left: 2px solid var(--workspace-border);
  background: var(--workspace-subtle);
  padding: 12px 14px;
  font-size: 13px;
  overflow-wrap: anywhere;
}
.mail-subject {
  font-weight: 600;
  margin-bottom: 8px;
}
.mail-body {
  white-space: pre-wrap;
  line-height: 1.8;
}
.action-result {
  padding: 8px 10px;
  background: var(--workspace-tint);
  color: var(--workspace-accent);
  font-size: 12px;
  line-height: 1.8;
  margin: 12px 0 0;
  overflow-wrap: anywhere;
}
.action-result.result-error {
  color: var(--workspace-warning);
  background: var(--workspace-warning-tint);
}
.plan-footer {
  border-top: 1px solid var(--assistant-line);
  padding: 14px 18px;
  justify-content: flex-end;
  background: var(--workspace-subtle);
}
button:focus-visible {
  outline: 2px solid var(--assistant-accent);
  outline-offset: 3px;
}
@media (max-width: 800px) {
  .plan-heading,
  .action-heading,
  .plan-footer {
    flex-wrap: wrap;
  }
  .plan-footer .el-button {
    margin-left: 0;
  }
}
</style>
