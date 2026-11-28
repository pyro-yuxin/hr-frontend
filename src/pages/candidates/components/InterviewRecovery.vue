<template>
  <div v-if="pending || uncertain" class="mt-4">
    <p class="form-hint mb-2">
      {{ pending ? '面试确认通知待发送。' : '请核对发件箱或向候选人确认送达情况，再登记结果。' }}
    </p>
    <el-button v-if="pending" :disabled="busy" @click="handle('resend')">重发确认通知</el-button>
    <template v-else>
      <el-button :disabled="busy" @click="handle('verified_delivered')">登记已送达</el-button>
      <el-button :disabled="busy" @click="handle('verified_unsent')">登记未送达</el-button>
    </template>
  </div>
  <div v-else-if="phase && cancellationHints[phase]" class="mt-4">
    <p class="form-hint mb-2">{{ cancellationHints[phase] }}</p>
    <el-button
      v-if="phase === 'cancel_pending' || phase === 'cancelling'"
      :disabled="busy"
      @click="handle('retry')"
    >
      重试取消日程
    </el-button>
    <el-button v-if="phase !== 'cancelled'" :disabled="busy" @click="handle('verified_cancelled')">
      登记日程已取消
    </el-button>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  recoverInterviewCancellation,
  recoverInterviewNotification,
  type CancellationAction,
  type Candidate,
  type NotificationAction,
} from '@/apis/candidate/api'
import { apiErrorMessage } from '@/apis/common/request'
import { confirmAction } from '@/utils/common/confirmAction'

const props = defineProps<{ candidate: Candidate }>()
const emit = defineEmits<{ updated: [] }>()
const busy = ref(false)
const phase = computed(() => props.candidate.interviews?.automation_state)
const pending = computed(() => phase.value === 'notify_pending')
const uncertain = computed(() => phase.value === 'notifying' || phase.value === 'notify_uncertain')
const cancellationHints: Record<string, string> = {
  cancel_pending: '拒面已登记，钉钉日程仍待取消。可重试取消，或在面试官日历核对后登记结果。',
  cancelling: '正在取消钉钉日程。若长时间无结果，可重试取消或核对面试官日历。',
  cancel_manual: '请在原面试官的钉钉日历中核对并取消此次面试，再登记结果。',
  cancelled: '钉钉面试日程已取消。',
}

async function handle(action: NotificationAction | CancellationAction) {
  const candidate = props.candidate
  const version = candidate.interviews?.updated_at
  if (!version || busy.value) return
  const text = {
    resend: `向 ${candidate.name}（${candidate.email}）重发已有面试的确认通知。`,
    verified_delivered: `已核实 ${candidate.name} 收到了该场面试的确认通知。`,
    verified_unsent: `已核实此次投递结束且 ${candidate.name} 没有收到确认通知，登记后可重发。`,
    retry: `重试取消「${candidate.name}」此次面试的钉钉日程？`,
    verified_cancelled: `请确认已在面试官的钉钉日历中核实「${candidate.name}」此次面试日程已取消。`,
  }[action]
  busy.value = true
  try {
    const cancellation = action === 'retry' || action === 'verified_cancelled'
    if (
      !(await confirmAction(cancellation ? '核对钉钉日程取消' : '处理面试确认通知', text, '确认'))
    )
      return
    const result = cancellation
      ? await recoverInterviewCancellation(candidate.id, action, version)
      : await recoverInterviewNotification(candidate.id, action, version)
    ElMessage.info(result.message)
    emit('updated')
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '处理面试记录失败'))
  } finally {
    busy.value = false
  }
}
</script>
