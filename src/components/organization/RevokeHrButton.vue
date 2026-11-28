<template>
  <el-button
    v-if="employee.is_hr && !employee.is_superuser"
    link
    type="danger"
    :loading="saving"
    :disabled="confirming"
    @click="revoke"
    >撤销 HR</el-button
  >
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { revokeHR } from '@/apis/user/api'
import { apiErrorMessage } from '@/apis/common/request'
import type { User } from '@/stores/user/store'

const props = defineProps<{ employee: User }>()
const emit = defineEmits<{ revoked: [] }>()
const confirming = ref(false)
const saving = ref(false)

async function revoke() {
  if (confirming.value || saving.value) return
  const { id, realname } = props.employee
  confirming.value = true
  try {
    await ElMessageBox.confirm(`撤销“${realname}”的 HR 权限并清空其管辖部门？`, '撤销 HR', {
      type: 'warning',
      confirmButtonText: '确认撤销',
      cancelButtonText: '取消',
    })
  } catch {
    return
  } finally {
    confirming.value = false
  }
  saving.value = true
  try {
    await revokeHR(id)
    ElMessage.success('已撤销 HR 权限')
    emit('revoked')
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '撤销 HR 权限失败'))
  } finally {
    saving.value = false
  }
}
</script>
