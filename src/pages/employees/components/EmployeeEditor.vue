<template>
  <el-dialog
    v-model="visible"
    title="编辑员工资料"
    width="540px"
    :close-on-click-modal="!saving"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    destroy-on-close
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="save">
      <el-form-item label="邮箱"><el-input :model-value="employee?.email" disabled /></el-form-item>
      <el-form-item label="用户名" prop="username"
        ><el-input v-model="form.username" maxlength="50"
      /></el-form-item>
      <el-form-item label="真实姓名" prop="realname"
        ><el-input v-model="form.realname" maxlength="50"
      /></el-form-item>
      <el-form-item label="手机号" prop="phone_number"
        ><el-input v-model="form.phone_number" maxlength="20" placeholder="可留空"
      /></el-form-item>
      <el-form-item label="所属部门" prop="department_id">
        <el-select
          v-model="form.department_id"
          :disabled="employee?.is_hiring_manager && !store.canAssignDepartmentHeads"
          filterable
          placeholder="请选择部门"
          class="w-full"
        >
          <el-option
            v-for="dept in departments"
            :key="dept.id"
            :value="dept.id"
            :label="dept.name"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        v-if="store.canAssignDepartmentHeads"
        :label="departmentManagerLabel(departments.find((dept) => dept.id === form.department_id))"
      >
        <el-switch v-model="form.is_hiring_manager" active-text="负责所属部门的招聘需求" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="saving" @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="save">保存修改</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { updateEmployee, type EmployeeProfile } from '@/apis/employee/api'
import { apiErrorMessage } from '@/apis/common/request'
import { confirmAction } from '@/utils/common/confirmAction'
import {
  departmentManagerLabel,
  useUserStore,
  type User,
  type Department,
} from '@/stores/user/store'

const props = defineProps<{ employee: User | null; departments: Department[] }>()
const visible = defineModel<boolean>({ required: true })
const emit = defineEmits<{ saved: [] }>()
const store = useUserStore()
const formRef = ref<FormInstance>()
const saving = ref(false)
const form = reactive<EmployeeProfile>({
  username: '',
  realname: '',
  phone_number: '',
  department_id: '',
  is_hiring_manager: false,
})
const rules: FormRules = {
  username: [{ required: true, whitespace: true, message: '请输入用户名', trigger: 'blur' }],
  realname: [{ required: true, whitespace: true, message: '请输入真实姓名', trigger: 'blur' }],
  department_id: [{ required: true, message: '请选择所属部门', trigger: 'change' }],
  phone_number: [
    { pattern: /^\+?\d{6,20}$/, message: '请输入 6–20 位数字，可使用 + 前缀', trigger: 'blur' },
  ],
}
watch(visible, (open) => {
  if (open && props.employee)
    Object.assign(form, {
      username: props.employee.username,
      realname: props.employee.realname,
      phone_number: props.employee.phone_number || '',
      department_id: props.employee.department?.id || '',
      is_hiring_manager: props.employee.is_hiring_manager || false,
    })
})
async function save() {
  const employee = props.employee
  if (saving.value || !employee) return
  saving.value = true
  try {
    if (!(await formRef.value?.validate().catch(() => false))) return
    const payload = {
      ...form,
      username: form.username.trim(),
      realname: form.realname.trim(),
      phone_number: form.phone_number?.trim() || null,
    }
    if (
      payload.department_id !== employee.department?.id ||
      payload.is_hiring_manager !== !!employee.is_hiring_manager
    ) {
      const department = props.departments.find((dept) => dept.id === payload.department_id)
      const message = `「${employee.realname}」的所属部门将设为${department?.name || '所选部门'}，${payload.is_hiring_manager ? '拥有' : '不具备'}该部门的招聘负责人权限。`
      if (!(await confirmAction('变更员工部门或权限', message, '确认变更'))) return
    }
    // 只提交编辑过的字段，避免旧表单覆盖其他人刚调整的部门或负责人资格。
    const changes: Partial<EmployeeProfile> = {}
    if (payload.username !== employee.username) changes.username = payload.username
    if (payload.realname !== employee.realname) changes.realname = payload.realname
    if (payload.phone_number !== employee.phone_number) changes.phone_number = payload.phone_number
    if (payload.department_id !== employee.department?.id && payload.department_id)
      changes.department_id = payload.department_id
    if (
      store.canAssignDepartmentHeads &&
      payload.is_hiring_manager !== !!employee.is_hiring_manager
    )
      changes.is_hiring_manager = payload.is_hiring_manager
    if (!Object.keys(changes).length) {
      visible.value = false
      return
    }
    const updated = await updateEmployee(employee.id, changes)
    if (updated.id === store.user?.id && store.accessToken) store.login(updated, store.accessToken)
    ElMessage.success(
      updated.is_hiring_manager && updated.needs_initial_password
        ? '负责人已任命，请由超级管理员在「负责人管理」设置初始密码'
        : '员工资料已更新',
    )
    visible.value = false
    emit('saved')
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '保存员工资料失败'))
  } finally {
    saving.value = false
  }
}
</script>
