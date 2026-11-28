<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { createEmployeeEntry } from '@/apis/user/api'
import { apiErrorMessage } from '@/apis/common/request'
import type { Department } from '@/stores/user/store'

const props = defineProps<{ departments: Department[]; manager?: boolean }>()
const visible = defineModel<boolean>({ required: true })
const emit = defineEmits<{ saved: [] }>()
const formRef = ref<FormInstance>()
const blank = () => ({ realname: '', username: '', email: '', department_id: '', password: '' })
const form = reactive(blank())
const saving = ref(false)
const rules: FormRules = {
  realname: [{ required: true, whitespace: true, message: '请输入姓名' }],
  username: [{ required: true, whitespace: true, message: '请输入用户名' }],
  department_id: [{ required: true, message: '请选择部门' }],
  email: [{ required: true, type: 'email', message: '请输入有效邮箱' }],
  password: [
    { required: true, whitespace: true, min: 8, max: 64, message: '请设置 8 至 64 个字符的密码' },
  ],
}
watch(visible, () => Object.assign(form, blank()))
async function save() {
  if (saving.value || !(await formRef.value?.validate().catch(() => false))) return
  saving.value = true
  try {
    await createEmployeeEntry({
      ...form,
      is_hiring_manager: !!props.manager,
      password: form.password,
    })
    ElMessage.success(props.manager ? '负责人账号已创建' : '员工账号已创建')
    visible.value = false
    emit('saved')
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '保存失败'))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="manager ? '新建负责人账号' : '新建员工账号'"
    width="min(460px, 94vw)"
    destroy-on-close
    :close-on-click-modal="false"
    :show-close="!saving"
    :close-on-press-escape="!saving"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      :disabled="saving"
      @submit.prevent="save"
    >
      <el-form-item label="姓名" prop="realname"
        ><el-input v-model="form.realname" maxlength="50"
      /></el-form-item>
      <el-form-item label="用户名" prop="username"
        ><el-input v-model="form.username" maxlength="50"
      /></el-form-item>
      <el-form-item label="登录邮箱" prop="email"
        ><el-input v-model.trim="form.email" maxlength="100"
      /></el-form-item>
      <el-form-item label="所属部门" prop="department_id">
        <el-select v-model="form.department_id" filterable
          ><el-option v-for="d in departments" :key="d.id" :value="d.id" :label="d.name"
        /></el-select>
      </el-form-item>
      <el-form-item label="登录密码" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          show-password
          autocomplete="new-password"
          maxlength="64"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="saving" @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="save">创建账号</el-button>
    </template>
  </el-dialog>
</template>
