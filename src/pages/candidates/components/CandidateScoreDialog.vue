<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import axios from 'axios'
import { getCandidateAiScore, getScoringStatus, retryScoring } from '@/apis/candidate/api'
import type { Candidate, CandidateAIScoreResponse, ScoringStatus } from '@/apis/candidate/api'
import { apiErrorMessage } from '@/apis/common/request'

const props = defineProps<{ candidate: Candidate }>()
const emit = defineEmits<{ close: [] }>()
const score = ref<CandidateAIScoreResponse | null>(null)
const status = ref<ScoringStatus | null>(null)
const error = ref('')
const busy = ref(false)
// 每份投递独立挂载，切换或关闭弹窗时取消属于原投递的所有请求。
const controller = new AbortController()
const signal = controller.signal
const stateText: Record<ScoringStatus['state'], string> = {
  pending: '投递已收到，正在等待评分。',
  running: '正在处理简历并生成评分。',
  failed: '本次评分未完成。',
  completed: '评分已完成。',
  skipped: '投递已进入后续阶段，评分任务已结束。',
}
const dimensions = [
  ['overall_score', '综合得分'],
  ['work_experience_score', '工作经验'],
  ['technical_skills_score', '技术能力'],
  ['soft_skills_score', '软技能'],
  ['educational_background_score', '教育背景'],
  ['project_experience_score', '项目经验'],
] as const

async function load(retry = false) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  const id = props.candidate.id
  try {
    if (!status.value && !retry) {
      try {
        score.value = await getCandidateAiScore(id, signal)
        return
      } catch (cause) {
        if (!axios.isAxiosError(cause) || cause.response?.status !== 404) throw cause
      }
    }
    status.value = retry ? await retryScoring(id, signal) : await getScoringStatus(id, signal)
    if (status.value.state === 'completed') score.value = await getCandidateAiScore(id, signal)
  } catch (cause) {
    if (!signal.aborted) error.value = apiErrorMessage(cause, '获取评分状态失败')
  } finally {
    busy.value = false
  }
}

onMounted(() => load())
onBeforeUnmount(() => controller.abort())
</script>

<template>
  <el-dialog :model-value="true" :title="`AI 评分 · ${candidate.name}`" @close="emit('close')">
    <el-alert v-if="error" type="error" :closable="false" :title="error" />
    <template v-else-if="score">
      <el-alert
        type="info"
        :closable="false"
        class="mb-4"
        :title="`AI ${score.recommended_pass ? '建议通过' : '建议进一步复核'}（建议阈值 ${score.score_threshold} 分）；初筛结果由 HR 确认。`"
      />
      <el-descriptions :column="2" border>
        <el-descriptions-item v-for="[key, label] in dimensions" :key="key" :label="label">{{
          score.ai_score[key]
        }}</el-descriptions-item>
        <el-descriptions-item label="优势" :span="2">
          <ul>
            <li v-for="(text, index) in score.ai_score.strengths" :key="index">{{ text }}</li>
          </ul>
        </el-descriptions-item>
        <el-descriptions-item label="劣势" :span="2">
          <ul>
            <li v-for="(text, index) in score.ai_score.weaknesses" :key="index">{{ text }}</li>
          </ul>
        </el-descriptions-item>
        <el-descriptions-item label="总结" :span="2">{{
          score.ai_score.summary
        }}</el-descriptions-item>
      </el-descriptions>
    </template>
    <el-alert
      v-else-if="status"
      :type="status.state === 'failed' ? 'warning' : 'info'"
      :title="stateText[status.state]"
      :description="status.error || undefined"
      :closable="false"
    />
    <p v-else aria-live="polite">正在读取评分…</p>
    <template #footer>
      <el-button v-if="status?.can_retry" type="primary" :loading="busy" @click="load(true)"
        >重新评分</el-button
      >
      <el-button
        v-if="!score && (error || status?.state === 'pending' || status?.state === 'running')"
        :loading="busy"
        @click="load()"
        >刷新</el-button
      >
      <el-button @click="emit('close')">关闭</el-button>
    </template>
  </el-dialog>
</template>
