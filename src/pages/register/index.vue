<template>
  <AuthLayout title="创建账户" subtitle="使用受邀邮箱和管理员发送的邀请码注册。">
    <el-form
      ref="ruleFormRef"
      :model="ruleForm"
      :rules="rules"
      label-position="top"
      class="auth-fields"
      @submit.prevent="submitForm(ruleFormRef)"
    >
      <el-form-item label="邮箱" prop="email">
        <el-input
          v-model="ruleForm.email"
          :validate-event="false"
          @input="ruleFormRef?.clearValidate('email')"
          autocomplete="email"
          size="large"
          placeholder="请输入邮箱地址"
        />
      </el-form-item>

      <el-form-item label="邀请码" prop="invite_code">
        <div class="flex w-full gap-x-4">
          <el-input
            v-model="ruleForm.invite_code"
            :validate-event="false"
            size="large"
            placeholder="请输入邀请码"
            @input="ruleFormRef?.clearValidate('invite_code')"
          />
        </div>
      </el-form-item>

      <el-form-item label="用户名" prop="username">
        <el-input
          v-model="ruleForm.username"
          :validate-event="false"
          size="large"
          placeholder="请输入用户名"
          @input="ruleFormRef?.clearValidate('username')"
        />
      </el-form-item>

      <el-form-item label="真实姓名" prop="realname">
        <el-input
          v-model="ruleForm.realname"
          :validate-event="false"
          size="large"
          placeholder="请输入真实姓名"
          @input="ruleFormRef?.clearValidate('realname')"
        />
      </el-form-item>

      <el-form-item label="密码" prop="password">
        <el-input
          v-model="ruleForm.password"
          :validate-event="false"
          @input="ruleFormRef?.clearValidate(['password', 'confirmPassword'])"
          autocomplete="new-password"
          type="password"
          size="large"
          placeholder="请输入密码"
          show-password
        />
      </el-form-item>

      <el-form-item label="确认密码" prop="confirmPassword">
        <el-input
          v-model="ruleForm.confirmPassword"
          :validate-event="false"
          @input="ruleFormRef?.clearValidate('confirmPassword')"
          type="password"
          size="large"
          placeholder="请再次输入密码"
          show-password
        />
      </el-form-item>

      <div>
        <el-button type="primary" native-type="submit" class="w-full" size="large">注册</el-button>
      </div>
    </el-form>

    <p class="auth-switch">
      已有账户？
      {{ ' ' }}
      <router-link to="/login">立即登录</router-link>
    </p>
  </AuthLayout>
</template>

<script lang="ts" setup>
import { reactive, ref } from 'vue'
import type { FormInstance, FormItemRule, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import AuthLayout from '@/components/layout/AuthLayout.vue'
import { register, type RegisterData } from '@/apis/user/api'
import { apiErrorMessage } from '@/apis/common/request'

const router = useRouter()
const ruleFormRef = ref<FormInstance>()

const ruleForm = reactive({
  email: '',
  invite_code: '',
  username: '',
  realname: '',
  password: '',
  confirmPassword: '',
})

// 输入和失焦都不触发校验，提交时统一检查两次密码。
const validatePass: NonNullable<FormItemRule['validator']> = (_rule, value, callback) => {
  if (value === '') {
    callback(new Error('请再次输入密码'))
  } else if (value !== ruleForm.password) {
    callback(new Error('两次输入的密码不一致!'))
  } else {
    callback()
  }
}

const rules = reactive<FormRules<typeof ruleForm>>({
  email: [
    { required: true, message: '请输入邮箱地址' },
    { type: 'email', message: '请输入正确的邮箱地址' },
  ],
  invite_code: [{ required: true, message: '请输入邀请码' }],
  username: [
    { required: true, message: '请输入用户名' },
    { min: 2, max: 20, message: '用户名长度应为 2 到 20 个字符' },
  ],
  realname: [
    { required: true, message: '请输入真实姓名' },
    { min: 2, max: 20, message: '真实姓名长度应为 2 到 20 个字符' },
  ],
  password: [
    { required: true, message: '请输入密码' },
    { min: 8, max: 64, message: '密码长度应为 8 到 64 个字符' },
  ],
  confirmPassword: [{ required: true, message: '请再次输入密码' }, { validator: validatePass }],
})

async function submitForm(formEl: FormInstance | undefined) {
  if (!formEl) return
  await formEl.validate(async (valid) => {
    if (valid) {
      try {
        await register(ruleForm as RegisterData)
        ElMessage.success('注册成功，请登录！')
        router.push('/login')
      } catch (error) {
        ElMessage.error(apiErrorMessage(error, '注册失败'))
      }
    } else {
      ElMessage.error('请修正表单中的错误')
    }
  })
}
</script>
