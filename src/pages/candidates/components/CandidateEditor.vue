<template>
  <el-dialog
    v-model="visible"
    title="编辑候选人资料"
    width="520px"
    :show-close="!saving"
    :close-on-click-modal="!saving"
    :close-on-press-escape="!saving"
    destroy-on-close
  >
    <el-form label-position="top" @submit.prevent="save">
      <el-form-item label="姓名" required :error="nameError"
        ><el-input v-model="form.name" maxlength="50"
      /></el-form-item>
      <el-form-item label="性别"
        ><el-radio-group v-model="form.gender">
          <el-radio value="男">男</el-radio><el-radio value="女">女</el-radio
          ><el-radio value="未知">未知</el-radio>
        </el-radio-group></el-form-item
      >
      <el-form-item label="出生日期"
        ><el-input v-model="form.birthday" maxlength="20" placeholder="例如 1998-01-01，可留空"
      /></el-form-item>
      <el-form-item label="联系电话"
        ><el-input v-model="form.phone_number" maxlength="20" placeholder="可留空"
      /></el-form-item>
      <el-form-item label="邮箱"
        ><el-input :model-value="candidate?.email" disabled
      /></el-form-item>
      <p class="form-hint">邮箱用于关联面试回信，已录入的投递保留原邮箱。</p>
    </el-form>
    <template #footer
      ><el-button :disabled="saving" @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="save">保存修改</el-button></template
    >
  </el-dialog>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import {
  updateCandidateProfile,
  type Candidate,
  type CandidateProfileData,
} from '@/apis/candidate/api'
import { candidateNameError } from '@/utils/candidate/fields'
import { apiErrorMessage } from '@/apis/common/request'

const props = defineProps<{ candidate: Candidate | null }>()
const visible = defineModel<boolean>({ required: true })
const emit = defineEmits<{ saved: [] }>()
const form = reactive<CandidateProfileData>({
  name: '',
  gender: '未知',
  birthday: '',
  phone_number: '',
})
const saving = ref(false)
const nameError = ref('')
watch(visible, (open) => {
  if (!open || !props.candidate) return
  const candidate = props.candidate
  Object.assign(form, {
    name: candidate.name,
    gender: candidate.gender || '未知',
    birthday: candidate.birthday || '',
    phone_number: candidate.phone_number || '',
  })
  nameError.value = ''
})
async function save() {
  if (saving.value || !props.candidate) return
  nameError.value = candidateNameError(form.name)
  if (nameError.value) return
  saving.value = true
  try {
    await updateCandidateProfile(props.candidate.id, {
      ...form,
      name: form.name.trim(),
      birthday: form.birthday?.trim() || null,
      phone_number: form.phone_number?.trim() || null,
    })
    visible.value = false
    ElMessage.success('候选人资料已更新')
    emit('saved')
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '保存候选人资料失败'))
  } finally {
    saving.value = false
  }
}
</script>
