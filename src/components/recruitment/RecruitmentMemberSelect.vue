<template>
  <el-select
    v-model="selected"
    filterable
    remote
    :remote-method="search"
    :loading="loading"
    @change="onChange"
    :disabled="!departmentId || disabled"
    placeholder="搜索本部门已绑定钉钉的员工"
    no-data-text="暂无已绑定钉钉的匹配员工"
    class="w-full"
  >
    <el-option
      v-for="member in options"
      :key="member.id"
      :value="member.id"
      :disabled="member.id === fallbackMember?.id"
      :label="member.realname || member.username"
    />
  </el-select>
  <p class="form-hint">面试官须先在「个人设置 → 安全」绑定钉钉。</p>
  <p v-if="total > 30" class="form-hint">共有 {{ total }} 位匹配员工，请输入姓名缩小范围。</p>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { getRecruitmentMembers, type RecruitmentMember } from '@/apis/position/api'
import { apiErrorMessage } from '@/apis/common/request'

const props = defineProps<{
  departmentId?: string
  disabled?: boolean
  initialMember?: RecruitmentMember | null
}>()
const selected = defineModel<string>({ required: true })
const emit = defineEmits<{ select: [member: RecruitmentMember] }>()
const members = ref<RecruitmentMember[]>([])
const loading = ref(false)
const total = ref(0)
let requestId = 0
// 当前面试官可能不在本页搜索结果中，仅保留其显示名供回显。
const fallbackMember = computed(() => {
  const initial = props.initialMember
  return initial?.id === selected.value &&
    !members.value.some((member) => member.id === selected.value)
    ? initial
    : null
})
const options = computed(() =>
  fallbackMember.value ? [fallbackMember.value, ...members.value] : members.value,
)
function onChange(id: string) {
  const member = options.value.find((option) => option.id === id)
  if (member) emit('select', member)
}
async function search(query = '') {
  const current = ++requestId
  if (!props.departmentId) {
    members.value = []
    total.value = 0
    loading.value = false
    return
  }
  loading.value = true
  try {
    const data = await getRecruitmentMembers(props.departmentId, query)
    if (current === requestId) {
      members.value = data.members
      total.value = data.total
    }
  } catch (error) {
    if (current === requestId) ElMessage.error(apiErrorMessage(error, '查询部门人员失败'))
  } finally {
    if (current === requestId) loading.value = false
  }
}
watch(
  () => props.departmentId,
  () => {
    void search()
  },
  { immediate: true },
)
</script>
