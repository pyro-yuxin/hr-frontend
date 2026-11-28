<template>
  <section class="workspace-page settings-page">
    <WorkspaceHeading title="个人设置" />

    <div class="settings-grid">
      <nav class="settings-nav" aria-label="个人设置分栏">
        <router-link
          :to="{ name: 'settings' }"
          :class="{ selected: !securitySection }"
          :aria-current="!securitySection ? 'page' : undefined"
          ><el-icon><User /></el-icon>个人资料</router-link
        >
        <router-link
          :to="{ name: 'settings', query: { section: 'security' } }"
          :class="{ selected: securitySection }"
          :aria-current="securitySection ? 'page' : undefined"
          ><el-icon><Lock /></el-icon>安全</router-link
        >
      </nav>
      <section
        v-show="!securitySection"
        class="content-panel profile-panel"
        aria-labelledby="profile-heading"
      >
        <header class="settings-section-heading">
          <span class="section-icon" data-icon-tone="blue"
            ><el-icon><User /></el-icon
          ></span>
          <div>
            <h2 id="profile-heading">个人资料</h2>
          </div>
        </header>
        <div class="settings-section-body" v-loading="profileLoading">
          <el-alert
            v-if="profileError"
            :title="profileError"
            type="error"
            show-icon
            :closable="false"
            class="section-alert"
          />
          <el-button v-if="!profileLoaded && !profileLoading" :icon="Refresh" @click="loadProfile"
            >重新加载</el-button
          >
          <el-form
            v-else
            ref="profileFormRef"
            :model="profile"
            :rules="profileRules"
            label-position="top"
            :disabled="profileLoading || savingProfile"
            @submit.prevent="saveProfile"
          >
            <div class="profile-identity">
              <span class="profile-avatar" aria-hidden="true">{{
                (userStore.user?.realname || '我').slice(0, 1)
              }}</span>
              <div>
                <strong>{{ userStore.user?.realname || '我的账号' }}</strong
                ><span>{{ userStore.user?.department?.name || '暂未分配部门' }}</span>
              </div>
            </div>
            <el-form-item v-if="userStore.user" label="系统角色">
              <EmployeeRoleTags :user="userStore.user" />
            </el-form-item>
            <el-form-item label="用户名" prop="username">
              <el-input
                v-model="profile.username"
                maxlength="50"
                autocomplete="username"
                placeholder="请输入用户名"
              />
            </el-form-item>
            <el-form-item label="真实姓名" prop="realname">
              <el-input
                v-model="profile.realname"
                maxlength="50"
                autocomplete="name"
                placeholder="请输入真实姓名"
              />
            </el-form-item>
            <el-form-item label="手机号" prop="phone_number">
              <el-input
                v-model="profile.phone_number"
                maxlength="20"
                autocomplete="tel"
                placeholder="选填，用于联系方式"
              />
            </el-form-item>
            <el-form-item label="登录邮箱">
              <el-input :model-value="userStore.user?.email || ''" readonly aria-readonly="true" />
              <p class="form-hint">邮箱用于登录，暂不支持在此修改。</p>
            </el-form-item>
            <div class="form-footer">
              <span class="form-hint">{{ profileChanged ? '有未保存的修改' : '资料已同步' }}</span>
              <div class="page-actions">
                <el-button :disabled="!profileChanged" @click="resetProfile">取消修改</el-button>
                <el-button
                  type="primary"
                  native-type="submit"
                  :loading="savingProfile"
                  :disabled="!profileChanged || !profileLoaded"
                  >保存资料</el-button
                >
              </div>
            </div>
          </el-form>
        </div>
      </section>

      <div v-show="securitySection" class="settings-secondary">
        <section class="content-panel" aria-labelledby="password-heading">
          <header class="settings-section-heading">
            <span class="section-icon" data-icon-tone="amber"
              ><el-icon><Lock /></el-icon
            ></span>
            <div>
              <h2 id="password-heading">登录密码</h2>
              <p>修改后需要在各设备重新登录。</p>
            </div>
          </header>
          <div class="settings-section-body">
            <el-alert
              v-if="passwordError"
              :title="passwordError"
              type="error"
              show-icon
              :closable="false"
              class="section-alert"
            />
            <el-form
              ref="passwordFormRef"
              :model="password"
              :rules="passwordRules"
              label-position="top"
              :disabled="changingPassword"
              @submit.prevent="savePassword"
            >
              <el-form-item label="当前密码" prop="old_password">
                <el-input
                  v-model="password.old_password"
                  type="password"
                  show-password
                  autocomplete="current-password"
                  placeholder="请输入当前密码"
                  maxlength="64"
                />
              </el-form-item>
              <div class="password-grid">
                <el-form-item label="新密码" prop="new_password">
                  <el-input
                    v-model="password.new_password"
                    type="password"
                    show-password
                    autocomplete="new-password"
                    placeholder="8–64 个字符"
                    maxlength="64"
                  />
                </el-form-item>
                <el-form-item label="确认新密码" prop="confirm_password">
                  <el-input
                    v-model="password.confirm_password"
                    type="password"
                    show-password
                    autocomplete="new-password"
                    placeholder="再次输入新密码"
                    maxlength="64"
                  />
                </el-form-item>
              </div>
              <div class="password-footer">
                <el-button type="primary" plain native-type="submit" :loading="changingPassword"
                  >修改密码</el-button
                >
              </div>
            </el-form>
          </div>
        </section>

        <section class="content-panel" aria-labelledby="dingtalk-heading">
          <header class="settings-section-heading">
            <span class="section-icon" data-icon-tone="teal"
              ><el-icon><Connection /></el-icon
            ></span>
            <div>
              <h2 id="dingtalk-heading">钉钉账号</h2>
              <p>绑定后可用于面试日程安排。</p>
            </div>
          </header>
          <div class="settings-section-body integration-body">
            <div class="integration-status" aria-live="polite">
              <span v-if="dingtalkLoading" class="form-hint">正在读取绑定状态…</span>
              <template v-else-if="!dingtalkError">
                <el-tag :type="nick ? 'success' : 'info'" size="small" effect="light">{{
                  nick ? '已绑定' : '未绑定'
                }}</el-tag>
                <span>{{ nick || '尚未绑定钉钉账号' }}</span>
              </template>
              <p v-else class="integration-error" role="alert">{{ dingtalkError }}</p>
            </div>
            <div class="page-actions">
              <el-button v-if="dingtalkError" :icon="Refresh" text @click="loadDingtalk"
                >重试</el-button
              >
              <el-button :loading="authorizing" :disabled="dingtalkLoading" @click="authorize"
                >{{ nick ? '重新授权' : '绑定钉钉账号'
                }}<el-icon class="el-icon--right"><ArrowRight /></el-icon
              ></el-button>
            </div>
          </div>
        </section>
      </div>
    </div>
  </section>
</template>

<script lang="ts" setup>
import EmployeeRoleTags from '@/components/organization/EmployeeRoleTags.vue'
import WorkspaceHeading from '@/components/common/WorkspaceHeading.vue'
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { isAxiosError } from 'axios'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { User, Lock, Connection, ArrowRight, Refresh } from '@element-plus/icons-vue'
import {
  changePassword,
  getCurrentUser,
  getDingtalkAuthorizeUrl,
  getDingtalkStatus,
  updateProfile,
} from '@/apis/user/api'
import { apiErrorMessage } from '@/apis/common/request'
import { confirmAction } from '@/utils/common/confirmAction'
import { useUserStore } from '@/stores/user/store'

const userStore = useUserStore()
const router = useRouter()
const route = useRoute()
const securitySection = computed(() => route.query.section === 'security')
const profileFormRef = ref<FormInstance>()
const passwordFormRef = ref<FormInstance>()
const profileLoading = ref(true)
const profileLoaded = ref(false)
const savingProfile = ref(false)
const changingPassword = ref(false)
const profileError = ref('')
const passwordError = ref('')
const profile = reactive({ username: '', realname: '', phone_number: '' })
const password = reactive({ old_password: '', new_password: '', confirm_password: '' })
const profileChanged = computed(
  () =>
    profileLoaded.value &&
    (profile.username !== userStore.user?.username ||
      profile.realname !== userStore.user?.realname ||
      profile.phone_number !== (userStore.user?.phone_number || '')),
)

const profileRules: FormRules<typeof profile> = {
  username: [
    { required: true, whitespace: true, message: '请输入用户名', trigger: 'blur' },
    { max: 50, message: '用户名最多 50 个字符', trigger: 'blur' },
    { pattern: /^[^\x00-\x1f\x7f]+$/, message: '用户名不能包含换行等控制字符', trigger: 'blur' },
  ],
  realname: [
    { required: true, whitespace: true, message: '请输入真实姓名', trigger: 'blur' },
    { max: 50, message: '真实姓名最多 50 个字符', trigger: 'blur' },
    { pattern: /^[^\x00-\x1f\x7f]+$/, message: '真实姓名不能包含换行等控制字符', trigger: 'blur' },
  ],
  phone_number: [
    {
      validator: (_rule, value: string, callback) => {
        const phone = value.trim()
        callback(
          !phone || (phone.length <= 20 && /^\+?[0-9]{6,20}$/.test(phone))
            ? undefined
            : new Error('请输入 6–20 位数字，可包含开头的 +'),
        )
      },
      trigger: 'blur',
    },
  ],
}
const passwordRules: FormRules<typeof password> = {
  old_password: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
  new_password: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 8, max: 64, message: '新密码需要 8–64 个字符', trigger: 'blur' },
    {
      validator: (_rule, value: string, callback) =>
        callback(
          value === password.old_password ? new Error('新密码不能与当前密码相同') : undefined,
        ),
      trigger: 'blur',
    },
  ],
  confirm_password: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (_rule, value: string, callback) =>
        callback(value !== password.new_password ? new Error('两次输入的新密码不一致') : undefined),
      trigger: 'blur',
    },
  ],
}

function resetProfile() {
  Object.assign(profile, {
    username: userStore.user?.username || '',
    realname: userStore.user?.realname || '',
    phone_number: userStore.user?.phone_number || '',
  })
  profileFormRef.value?.clearValidate()
  profileError.value = ''
}
async function loadProfile() {
  profileLoading.value = true
  profileError.value = ''
  const accessToken = userStore.accessToken
  try {
    const user = await getCurrentUser()
    // 退出登录后到达的旧请求不能重新写回个人资料。
    if (userStore.accessToken !== accessToken) return
    userStore.setUser(user)
    profileLoaded.value = true
    resetProfile()
  } catch (cause) {
    if (
      userStore.accessToken === accessToken &&
      isAxiosError(cause) &&
      [401, 403].includes(cause.response?.status || 0)
    ) {
      userStore.logout()
      await router.replace('/login')
      return
    }
    profileError.value = apiErrorMessage(cause, '读取个人资料失败，请重试')
  } finally {
    profileLoading.value = false
  }
}
async function saveProfile() {
  if (savingProfile.value || !profileLoaded.value || !profileChanged.value) return
  if (!(await profileFormRef.value?.validate().catch(() => false))) return
  savingProfile.value = true
  profileError.value = ''
  try {
    const user = await updateProfile({
      username: profile.username.trim(),
      realname: profile.realname.trim(),
      phone_number: profile.phone_number.trim() || null,
    })
    userStore.setUser(user)
    resetProfile()
    ElMessage.success('个人资料已保存')
  } catch (cause) {
    profileError.value = apiErrorMessage(cause, '保存个人资料失败')
  } finally {
    savingProfile.value = false
  }
}
async function savePassword() {
  if (changingPassword.value) return
  changingPassword.value = true
  passwordError.value = ''
  try {
    if (!(await passwordFormRef.value?.validate().catch(() => false))) return
    // 密码不做 trim，原样提交；服务器成功后清除登录态与表单中的密码。
    const payload = {
      old_password: password.old_password,
      new_password: password.new_password,
    }
    if (!(await confirmAction('修改登录密码', '保存后需要使用新密码重新登录。', '修改密码'))) return
    await changePassword(payload)
    clearPassword()
    userStore.logout()
    ElMessage.success('密码已修改，请使用新密码登录')
    await router.replace('/login')
  } catch (cause) {
    passwordError.value = apiErrorMessage(cause, '修改密码失败')
  } finally {
    changingPassword.value = false
  }
}
function clearPassword() {
  Object.assign(password, { old_password: '', new_password: '', confirm_password: '' })
}

const dingtalkLoading = ref(true)
const authorizing = ref(false)
const nick = ref('')
const dingtalkError = ref('')
async function loadDingtalk() {
  dingtalkLoading.value = true
  dingtalkError.value = ''
  try {
    const { dingding_user } = await getDingtalkStatus()
    nick.value = dingding_user?.nick || ''
  } catch (cause) {
    dingtalkError.value = apiErrorMessage(cause, '读取钉钉账号失败')
  } finally {
    dingtalkLoading.value = false
  }
}
async function authorize() {
  if (authorizing.value) return
  authorizing.value = true
  try {
    const { authorize_url } = await getDingtalkAuthorizeUrl()
    const url = new URL(authorize_url)
    if (url.origin !== 'https://login.dingtalk.com') throw new Error('钉钉授权地址无效')
    window.location.assign(url.href)
  } catch (cause) {
    ElMessage.error(apiErrorMessage(cause, '发起钉钉授权失败'))
  } finally {
    authorizing.value = false
  }
}
onMounted(loadProfile)
watch(
  securitySection,
  (visible) => {
    if (visible) void loadDingtalk()
    else clearPassword()
  },
  { immediate: true },
)
onBeforeUnmount(clearPassword)
</script>

<style scoped>
.settings-page {
  max-width: 1200px;
}
.settings-grid {
  display: grid;
  grid-template-columns: minmax(145px, 190px) minmax(0, 760px);
  align-items: start;
  gap: 24px;
}
.settings-nav {
  display: grid;
  gap: 4px;
  padding: 4px 0;
}
.settings-nav a {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 15px;
  border-radius: 8px;
  color: var(--workspace-muted);
  font-size: 14px;
  text-decoration: none;
}
.settings-nav a:hover {
  background: var(--workspace-subtle);
}
.settings-nav a.selected {
  background: var(--workspace-ink);
  color: white;
  font-weight: 600;
}
.settings-secondary {
  display: grid;
  gap: 24px;
}
.settings-section-heading {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 22px 24px;
  border-bottom: 1px solid var(--workspace-border);
}
.section-icon {
  display: grid;
  place-items: center;
  color: var(--icon-fg);
  background: var(--icon-bg);
  width: 38px;
  height: 38px;
  border-radius: 10px;
  font-size: 20px;
  flex-shrink: 0;
}
.settings-section-heading h2 {
  font-size: 16px;
  font-weight: 600;
  color: var(--workspace-ink);
  margin: 0;
}
.settings-section-heading p {
  font-size: 12px;
  margin: 5px 0 0;
  color: var(--workspace-muted);
}
.settings-section-body {
  padding: 24px;
}
.profile-identity {
  display: flex;
  align-items: center;
  gap: 13px;
  margin-bottom: 25px;
}
.profile-avatar {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--workspace-tint);
  color: var(--workspace-accent);
  font-size: 19px;
  font-weight: 600;
}
.profile-identity strong {
  display: block;
  font-size: 15px;
}
.profile-identity span:not(.profile-avatar) {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: var(--workspace-muted);
}
.form-footer {
  border-top: 1px solid var(--workspace-border);
  padding-top: 20px;
  margin-top: 25px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}
.form-footer .form-hint {
  margin: 0;
}
.password-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.password-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 4px;
}
.integration-body {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 20px;
}
.integration-status {
  display: flex;
  gap: 10px;
  align-items: center;
  font-size: 13px;
}
.integration-error {
  color: var(--workspace-danger);
  line-height: 1.6;
  margin: 0;
}
.section-alert {
  margin-bottom: 20px;
}
:deep(.el-input__wrapper) {
  min-height: 39px;
}
:deep(.el-input__inner[readonly]) {
  color: var(--workspace-muted);
}
:deep(.el-form-item) {
  margin-bottom: 22px;
}
@media (max-width: 760px) {
  .settings-grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }
  .settings-nav {
    display: flex;
    gap: 6px;
  }
}
@media (max-width: 480px) {
  .settings-section-heading,
  .settings-section-body {
    padding: 20px;
  }
  .password-grid {
    grid-template-columns: 1fr;
    gap: 0;
  }
  .form-footer {
    align-items: flex-start;
  }
}
</style>
