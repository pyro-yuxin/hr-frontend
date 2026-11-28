<template>
  <main class="career">
    <header class="masthead">
      <div class="wrap">
        <div class="brand"><BrandMark /><strong>知序平台</strong><span>招聘</span></div>
        <div v-if="job" class="opening">
          <p class="department"><DepartmentIcon :name="job.department" />{{ job.department }}</p>
          <h1>{{ job.title }}</h1>
          <p v-if="job.deadline" class="deadline">投递截止 {{ job.deadline.slice(0, 10) }}</p>
        </div>
      </div>
    </header>

    <div v-loading="loading" class="wrap career-body" :aria-busy="loading">
      <template v-if="job">
        <section class="job" aria-label="职位信息">
          <dl class="facts">
            <div class="salary">
              <dt>月薪</dt>
              <dd>{{ salary }}</dd>
            </div>
            <div>
              <dt>工作经验</dt>
              <dd>{{ job.work_year ? job.work_year + ' 年' : '经验不限' }}</dd>
            </div>
            <div>
              <dt>学历要求</dt>
              <dd>{{ job.education }}</dd>
            </div>
            <div>
              <dt>招聘人数</dt>
              <dd>{{ job.recruitment_count }} 人</dd>
            </div>
          </dl>
          <section v-if="job.description" class="job-section">
            <h2>岗位职责</h2>
            <p>{{ job.description }}</p>
          </section>
          <section v-if="job.requirements" class="job-section">
            <h2>任职要求</h2>
            <p>{{ job.requirements }}</p>
          </section>
        </section>

        <section class="application" aria-label="投递简历">
          <el-result
            v-if="received"
            icon="success"
            title="简历已投递"
            :sub-title="job.title"
            role="status"
          />
          <form v-else @submit.prevent="submit">
            <h2>投递简历</h2>
            <div class="field-pair">
              <label
                >姓名<input v-model.trim="name" required maxlength="50" autocomplete="name"
              /></label>
              <label
                >手机（选填）<input
                  v-model.trim="phone"
                  type="tel"
                  maxlength="20"
                  autocomplete="tel"
              /></label>
            </div>
            <label
              >邮箱<input
                v-model.trim="email"
                type="email"
                required
                maxlength="100"
                autocomplete="email"
            /></label>
            <label
              >相关经历（选填）<textarea v-model.trim="experience" rows="3" maxlength="4000" />
            </label>
            <div class="file-field">
              <label for="resume-file">简历文件</label>
              <div class="file-picker">
                <el-icon aria-hidden="true"><component :is="file ? Document : Upload" /></el-icon>
                <div class="file-copy">
                  <strong :title="file?.name">{{ file?.name || '选择简历文件' }}</strong>
                  <small>{{ file ? '点击可重新选择' : '支持 Word 或 PDF' }}</small>
                </div>
                <input
                  id="resume-file"
                  :key="jobId"
                  type="file"
                  required
                  accept=".pdf,.doc,.docx"
                  @change="pickFile"
                />
              </div>
            </div>
            <el-alert v-if="error" type="error" :title="error" :closable="false" show-icon />
            <el-button
              class="submit"
              type="primary"
              native-type="submit"
              :loading="sending"
              :disabled="sending"
              >提交投递</el-button
            >
          </form>
        </section>
      </template>
      <section v-else-if="!loading" class="unavailable">
        <h1>暂时无法投递</h1>
        <p>{{ error }}</p>
        <el-button @click="load">重新加载</el-button>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Document, Upload } from '@element-plus/icons-vue'
import DepartmentIcon from '@/components/organization/DepartmentIcon.vue'
import BrandMark from '@/components/common/BrandMark.vue'
import { apiErrorMessage } from '@/apis/common/request'
import axios from 'axios'
import { candidateEmailError, candidateNameError } from '@/utils/candidate/fields'
import { newSubmissionId } from '@/utils/candidate/submissionId'
import type { Position } from '@/apis/position/api'

type PublicJob = Pick<
  Position,
  | 'title'
  | 'description'
  | 'requirements'
  | 'min_salary'
  | 'max_salary'
  | 'education'
  | 'work_year'
  | 'deadline'
  | 'recruitment_count'
> & { department: string }
const route = useRoute()
const jobId = computed(() => String(route.params.id))
const job = ref<PublicJob | null>(null)
const salary = computed(() => {
  const low = job.value?.min_salary,
    high = job.value?.max_salary
  if (low && high)
    return low === high
      ? low.toLocaleString() + ' 元'
      : low.toLocaleString() + ' – ' + high.toLocaleString() + ' 元'
  if (low) return low.toLocaleString() + ' 元起'
  if (high) return '最高 ' + high.toLocaleString() + ' 元'
  return '面议'
})
const name = ref(''),
  email = ref(''),
  phone = ref(''),
  experience = ref('')
const file = ref<File>()
const loading = ref(true),
  sending = ref(false),
  received = ref(false),
  error = ref('')
const publicAPI = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL, timeout: 120000 })
let attempt = ''
let controller = new AbortController()

async function load() {
  controller.abort()
  controller = new AbortController()
  const { signal } = controller
  job.value = null
  loading.value = true
  received.value = sending.value = false
  error.value = name.value = email.value = phone.value = experience.value = ''
  file.value = undefined
  attempt = newSubmissionId()
  try {
    const res = await publicAPI.get<PublicJob>('/careers/' + encodeURIComponent(jobId.value), {
      signal,
    })
    if (!signal.aborted) job.value = res.data
  } catch (cause) {
    if (!signal.aborted) error.value = apiErrorMessage(cause, '职位信息加载失败')
  } finally {
    if (!signal.aborted) loading.value = false
  }
}
function pickFile(event: Event) {
  file.value = (event.target as HTMLInputElement).files?.[0]
}
async function submit() {
  if (sending.value || received.value) return
  error.value = candidateNameError(name.value) || candidateEmailError(email.value) || ''
  if (error.value) return
  if (!file.value || !/\.(pdf|docx?)$/i.test(file.value.name)) {
    error.value = '请选择 Word 或 PDF 简历'
    return
  }
  const { signal } = controller
  const data = new FormData()
  data.set('name', name.value)
  data.set('email', email.value)
  data.set('phone_number', phone.value)
  data.set('work_experience', experience.value)
  data.set('file', file.value)
  sending.value = true
  try {
    await publicAPI.put(
      '/careers/' + encodeURIComponent(jobId.value) + '/applications/' + attempt,
      data,
      { signal },
    )
    if (!signal.aborted) received.value = true
  } catch (cause) {
    if (!signal.aborted) error.value = apiErrorMessage(cause, '投递失败，请重试')
  } finally {
    if (!signal.aborted) sending.value = false
  }
}
watch(jobId, load, { immediate: true })
onBeforeUnmount(() => controller.abort())
</script>

<style scoped>
.career {
  --page-gutter: clamp(18px, 4vw, 52px);
  min-height: 100dvh;
  background: var(--workspace-bg);
}
.wrap {
  width: min(100%, 1216px);
  margin-inline: auto;
  padding-inline: var(--page-gutter);
}
.masthead {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  color: #fff;
  background: #191919;
}
/* 等距弧线集中在页首右侧，为左侧职位名称保留安静的阅读区域。 */
.masthead::before {
  content: '';
  position: absolute;
  z-index: -1;
  inset: 0;
  background: repeating-radial-gradient(
    ellipse 64% 150% at 98% 142%,
    transparent 0 17px,
    #ffffff26 18px,
    transparent 19px 24px
  );
  mask-image: linear-gradient(100deg, transparent 30%, #000 95%);
}
.brand,
.department {
  display: flex;
  align-items: center;
  gap: 10px;
}
.brand {
  min-height: 66px;
  border-bottom: 1px solid #ffffff28;
}
.brand :deep(.brand-mark) {
  width: 31px;
  height: 31px;
  background: #fff;
  color: #191919;
}
.brand strong {
  font-size: 17px;
}
.brand > span:last-child {
  border-left: 1px solid #ffffff4a;
  padding-left: 12px;
  color: #ccc;
  font-size: 13px;
}
.opening {
  padding-block: clamp(26px, 3.2vw, 44px) clamp(30px, 4vw, 52px);
}
.department,
.deadline {
  color: #ddd;
  font-size: 13px;
}
.department .department-icon {
  width: 25px;
  height: 25px;
  border-radius: 7px;
  font-size: 15px;
}
.opening h1 {
  margin: 8px 0 0;
  max-width: 23em;
  font-size: clamp(28px, 3.4vw, 48px);
  line-height: 1.22;
  font-weight: 660;
  letter-spacing: -0.035em;
  overflow-wrap: anywhere;
}
.deadline {
  margin-top: 12px;
}
.career-body {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.95fr);
  align-items: start;
  gap: clamp(24px, 5vw, 72px);
  min-height: 180px;
  padding-block: clamp(24px, 3vw, 44px) 52px;
}
.facts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  row-gap: 18px;
  column-gap: 12px;
}
.facts .salary {
  grid-column: 1/-1;
}
.facts dt,
.file-copy small {
  color: var(--workspace-muted);
  font-size: 12px;
}
.facts dd {
  margin: 2px 0 0;
  color: var(--workspace-ink);
  font-size: 16px;
  font-weight: 600;
}
.salary dd {
  font-size: clamp(21px, 2vw, 28px);
  letter-spacing: -0.035em;
  font-variant-numeric: tabular-nums;
}
.job-section {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid var(--workspace-border);
}
.job h2,
.application h2,
.unavailable h1 {
  color: var(--workspace-ink);
  font-weight: 650;
}
.job h2 {
  font-size: 17px;
}
.job-section p {
  margin: 8px 0 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.85;
}
.application,
.unavailable {
  min-width: 0;
  padding: clamp(20px, 2.6vw, 32px);
  border: 1px solid var(--workspace-border);
  border-radius: var(--radius-panel);
  background: var(--workspace-surface);
  box-shadow: var(--shadow-panel);
}
.application h2 {
  font-size: 22px;
  letter-spacing: -0.035em;
}
.application form {
  display: grid;
  gap: 16px;
}
.field-pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.application label,
.file-field {
  display: grid;
  min-width: 0;
  gap: 6px;
}
.application label {
  font-weight: 550;
  font-size: 13px;
}
input:not([type='file']),
textarea {
  width: 100%;
  padding: 9px 12px;
  border: 1px solid var(--workspace-border);
  border-radius: var(--radius-control);
  background: var(--workspace-surface);
  font-weight: 400;
}
textarea {
  resize: vertical;
  min-height: 70px;
}
.file-picker {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border: 1px dashed #aaa;
  border-radius: var(--radius-control);
  background: var(--workspace-bg);
}
.file-picker:hover {
  background: var(--workspace-tint);
}
.file-picker:focus-within {
  outline: 2px solid var(--workspace-ink);
  outline-offset: 2px;
}
.file-picker .el-icon {
  flex: none;
  font-size: 22px;
}
.file-copy {
  min-width: 0;
}
.file-copy strong,
.file-copy small {
  display: block;
}
.file-copy strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.file-picker input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}
.submit {
  width: 100%;
  min-height: 42px;
}
.unavailable {
  grid-column: 1/-1;
}
.unavailable h1 {
  font-size: 24px;
}
.unavailable p {
  margin: 8px 0 16px;
}
@media (max-width: 760px) {
  .career-body {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }
  .job-section {
    margin-top: 16px;
    padding-top: 14px;
  }
  .brand {
    min-height: 54px;
  }
}
@media (max-width: 400px) {
  .field-pair {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
