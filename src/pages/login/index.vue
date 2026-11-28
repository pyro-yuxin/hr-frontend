<template>
  <AuthLayout title="登录账户">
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
          autocomplete="email"
          size="large"
          placeholder="请输入邮箱地址"
        />
      </el-form-item>

      <el-form-item label="密码" prop="password">
        <el-input
          v-model="ruleForm.password"
          autocomplete="current-password"
          type="password"
          size="large"
          placeholder="请输入密码"
          show-password
        />
      </el-form-item>

      <div>
        <el-button type="primary" native-type="submit" class="w-full" size="large">登录</el-button>
      </div>
    </el-form>

    <p class="auth-switch">
      还没有账户？
      {{ ' ' }}
      <router-link to="/register">立即注册</router-link>
    </p>
  </AuthLayout>
</template>

<script lang="ts" setup>
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import AuthLayout from '@/components/layout/AuthLayout.vue'
import { login, type LoginData } from '@/apis/user/api'
import { useUserStore } from '@/stores/user/store'
import { apiErrorMessage } from '@/apis/common/request'

const router = useRouter()
const ruleFormRef = ref<FormInstance>()

const ruleForm = reactive({
  email: '',
  password: '',
})

const rules = reactive<FormRules<typeof ruleForm>>({
  email: [
    { required: true, message: '请输入邮箱地址', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱地址', trigger: ['blur', 'change'] },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 64, message: '密码长度应为 6 到 64 个字符', trigger: 'blur' },
  ],
})

async function submitForm(formEl: FormInstance | undefined) {
  if (!formEl) return
  await formEl.validate(async (valid) => {
    if (valid) {
      try {
        // 执行登录请求
        const res = await login(ruleForm as LoginData)
        // 如果上面的网络请求的状态为非200，就会走到catch块中，所以这里不需要再判断状态码了
        const user = res.user
        const accessToken = res.access_token
        // 将用户信息和访问令牌存储到 Pinia 中
        const userStore = useUserStore()
        userStore.login(user, accessToken)
        ElMessage.success('登录成功')
        router.push('/')
      } catch (error) {
        ElMessage.error(apiErrorMessage(error, '登录失败'))
      }
    } else {
      ElMessage.error('请修正表单中的错误')
    }
  })
}
</script>
