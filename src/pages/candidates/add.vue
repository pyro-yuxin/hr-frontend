<template>
  <section class="workspace-page resume-entry">
    <header class="entry-heading">
      <div class="mb-3">
        <el-button link class="back-link" @click="goBackToCandidates">
          <el-icon><ArrowLeft /></el-icon>
          <span class="ml-1">返回列表</span>
        </el-button>
      </div>
      <h1 class="page-title">添加候选人</h1>
    </header>
    <div class="content-area">
      <section class="content-panel resume-panel">
        <h2 class="entry-section-title">简历原件</h2>
        <div class="pdf-viewer">
          <el-upload
            v-if="!resumeFileName"
            name="resume_file"
            class="upload-demo"
            drag
            :http-request="handleUploadResume"
            :show-file-list="false"
            :accept="resumeExtensions.join(',')"
          >
            <el-icon class="el-icon--upload"><upload-filled /></el-icon>
            <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
            <template #tip>
              <div class="el-upload__tip">支持 Word（.doc、.docx）和 PDF（.pdf）简历</div>
            </template>
          </el-upload>
          <ResumePreview v-else :file-name="resumeFileName" />
        </div>
      </section>
      <div class="content-panel ocr-form">
        <h2 class="entry-section-title">候选人资料</h2>
        <el-alert
          v-if="startingParse || ocrTaskId"
          class="parse-notice"
          type="info"
          show-icon
          :closable="false"
          :title="
            startingParse
              ? '正在识别简历，可先查看预览或填写表单。'
              : '识别任务仍在运行，可点击“查询识别结果”。'
          "
        />
        <el-alert
          v-if="parseError"
          class="parse-notice"
          type="error"
          show-icon
          :closable="false"
          :title="parseError"
        />
        <el-alert
          v-if="extractionWarnings.length"
          class="parse-notice"
          type="warning"
          show-icon
          :closable="false"
          title="部分识别字段需要核对"
          :description="extractionWarnings.join('；')"
        />
        <el-form :model="ocrResult" label-position="top" class="resume-fields">
          <el-form-item label="职位">
            <el-select v-model="selectedPosition" placeholder="选择投递职位">
              <el-option
                v-for="position in positions"
                :key="position.id"
                :label="position.title"
                :value="position.id"
              ></el-option>
              <template #footer v-if="hasMorePositions">
                <el-button link type="primary" :loading="loadingPositions" @click="loadPositions">
                  加载更多职位
                </el-button>
              </template>
            </el-select>
          </el-form-item>
          <el-form-item label="姓名" :error="nameValidation">
            <el-input v-model="ocrResult.name" @blur="nameTouched = true"></el-input>
          </el-form-item>
          <el-form-item label="性别">
            <el-input v-model="ocrResult.gender"></el-input>
          </el-form-item>
          <el-form-item label="出生日期">
            <el-input v-model="ocrResult.birthday"></el-input>
          </el-form-item>
          <el-form-item label="手机号">
            <el-input v-model="ocrResult.phone_number"></el-input>
          </el-form-item>
          <el-form-item label="邮箱" :error="emailValidation">
            <el-input v-model="ocrResult.email" @blur="emailTouched = true"></el-input>
          </el-form-item>
          <el-form-item label="最高学历">
            <el-input v-model="ocrResult.highest_education" maxlength="100"></el-input>
          </el-form-item>
          <el-form-item label="教育经历">
            <el-input type="textarea" v-model="ocrResult.education_experience" :rows="3"></el-input>
          </el-form-item>
          <el-form-item label="工作经历">
            <el-input type="textarea" v-model="ocrResult.work_experience" :rows="4"></el-input>
          </el-form-item>
          <el-form-item label="项目经历">
            <el-input type="textarea" v-model="ocrResult.project_experience" :rows="8"></el-input>
          </el-form-item>
          <el-form-item label="技能">
            <el-input type="textarea" v-model="ocrResult.skills" :rows="3"></el-input>
          </el-form-item>
          <el-form-item label="自我评价">
            <el-input type="textarea" v-model="ocrResult.self_evaluation" :rows="3"></el-input>
          </el-form-item>
          <el-form-item label="其他信息">
            <el-input type="textarea" v-model="ocrResult.other_information" :rows="3"></el-input>
          </el-form-item>
          <el-form-item>
            <div class="text-right">
              <el-button
                v-if="ocrTaskId"
                :loading="queryingResult"
                :disabled="startingParse"
                @click="refreshOcrResult"
                >查询识别结果</el-button
              >
              <el-button
                v-else-if="canRetryParse"
                :loading="startingParse"
                @click="startResumeParse"
                >重新解析此简历</el-button
              >
              <el-button type="primary" :loading="submitting" @click="createCandidateFunc"
                >添加候选人</el-button
              >
            </div>
          </el-form-item>
        </el-form>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, type UploadRequestOptions } from 'element-plus'
import { ArrowLeft, UploadFilled } from '@element-plus/icons-vue'
import axios from 'axios'
import fullLoading from '@/utils/common/fullLoading'
import { apiErrorMessage } from '@/apis/common/request'
import ResumePreview from '@/components/resume/ResumePreview.vue'
import { candidateEmailError, candidateNameError } from '@/utils/candidate/fields'
import { newSubmissionId } from '@/utils/candidate/submissionId'

import {
  createCandidate,
  uploadResume,
  parseResume,
  getResumeParseTaskStatus,
  type CandidateCreateData,
  type ResumeOCRResult,
} from '@/apis/candidate/api'
import { getPositionList, type PositionListItem } from '@/apis/position/api'

interface OcrResult {
  name: string
  gender: string
  birthday: string
  phone_number: string
  email: string
  highest_education: string
  education_experience: string
  work_experience: string
  project_experience: string
  skills: string
  self_evaluation: string
  other_information: string
}

const POLL_INTERVAL_MS = 3000
const POLL_MAX_TIMES = 20

const selectedPosition = ref<string>('')
const positions = ref<PositionListItem[]>([])
const resumeId = ref<string | null>(null)
const resumeFileName = ref('')
const ocrTaskId = ref('')
const canRetryParse = ref(false)
const startingParse = ref(false)
const queryingResult = ref(false)
const parseError = ref('')
const extractionWarnings = ref<string[]>([])
const nameTouched = ref(false)
const emailTouched = ref(false)
const formSubmitted = ref(false)
const submitting = ref(false)
const submissionIds = new Map<string, string>()
const controller = new AbortController()
const loadingPositions = ref(false)
const hasMorePositions = ref(true)
let nextPositionPage = 1
const ocrResult = ref<Partial<OcrResult>>({})
let parseStartValues: Partial<OcrResult> = {}
const nameValidation = computed(() =>
  nameTouched.value || formSubmitted.value ? candidateNameError(ocrResult.value.name) : '',
)
const emailValidation = computed(() =>
  emailTouched.value || formSubmitted.value ? candidateEmailError(ocrResult.value.email) : '',
)
const router = useRouter()

const goBackToCandidates = (): void => {
  router.push({ name: 'candidates' })
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

const normalizeOcrResult = (ocrResp: ResumeOCRResult | null | undefined): Partial<OcrResult> => {
  if (!ocrResp) {
    return {}
  }

  const processedOcrResult: Partial<OcrResult> = {}
  const fields = [
    'name',
    'gender',
    'birthday',
    'phone_number',
    'email',
    'highest_education',
    'education_experience',
    'work_experience',
    'project_experience',
    'skills',
    'self_evaluation',
    'other_information',
  ] as const
  for (const key of fields) {
    const value = ocrResp[key]
    if (typeof value === 'string') {
      processedOcrResult[key] = value.replace(/\\n/g, '\n')
    } else if (value === null) {
      processedOcrResult[key] = ''
    }
  }

  return processedOcrResult
}

const applyOcrResult = (result: ResumeOCRResult | null | undefined, partial = false): void => {
  const fields = normalizeOcrResult(result)
  const warnings = new Set(result?.extraction_warnings || [])
  for (const key of ['name', 'email'] as const) {
    if (
      fields[key] &&
      (key === 'name' ? candidateNameError(fields[key]) : candidateEmailError(fields[key]))
    ) {
      fields[key] = ''
      warnings.add(`${key === 'name' ? '姓名' : '邮箱'}识别格式不正确，已留空，请核对原件后填写。`)
    }
  }
  for (const [key, value] of Object.entries(fields) as [keyof OcrResult, string][]) {
    // 识别期间仍可编辑表单；迟到的识别结果不能覆盖手动修改。
    if (partial ? !ocrResult.value[key] : ocrResult.value[key] === parseStartValues[key]) {
      ocrResult.value[key] = value
    }
  }
  extractionWarnings.value = [...warnings]
}

const loadPositions = async (): Promise<void> => {
  if (loadingPositions.value || !hasMorePositions.value) return
  loadingPositions.value = true
  const size = 30
  try {
    const resp = await getPositionList({ page: nextPositionPage, size, recruitment_status: 'open' })
    const seen = new Set(positions.value.map((position) => position.id))
    positions.value.push(
      ...resp.positions.filter((position) => position.can_manage && !seen.has(position.id)),
    )
    hasMorePositions.value = nextPositionPage * size < resp.total
    nextPositionPage += 1
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '获取职位列表失败'))
  } finally {
    loadingPositions.value = false
  }
}

onMounted(loadPositions)
onBeforeUnmount(() => {
  controller.abort()
  fullLoading.hide()
})

const readOcrResult = async (): Promise<boolean> => {
  const info = await getResumeParseTaskStatus(ocrTaskId.value, controller.signal).catch(
    (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        ocrTaskId.value = ''
        canRetryParse.value = true
        throw new Error('解析任务已过期，请重新解析')
      }
      throw error
    },
  )
  if (info.status === 'running') return false
  ocrTaskId.value = ''
  if (info.status === 'failed') {
    canRetryParse.value = true
    if (info.result) {
      applyOcrResult(info.result, true)
      throw new Error(`${info.error || '字段提取失败'} 已从正文识别到部分联系信息，请核对表单。`)
    }
    throw new Error(info.error || '简历解析失败')
  }
  applyOcrResult(info.result)
  parseError.value = ''
  if (extractionWarnings.value.length) ElMessage.warning('简历已识别，请核对提示中的字段')
  else ElMessage.success('简历识别成功')
  return true
}

const refreshOcrResult = async () => {
  if (!ocrTaskId.value || startingParse.value || queryingResult.value) return
  queryingResult.value = true
  parseError.value = ''
  try {
    if (!(await readOcrResult())) ElMessage.info('简历仍在识别中')
  } catch (error) {
    if (!controller.signal.aborted) parseError.value = apiErrorMessage(error, '查询识别结果失败')
  } finally {
    queryingResult.value = false
  }
}

const startResumeParse = async (): Promise<void> => {
  if (!resumeId.value || startingParse.value || ocrTaskId.value) return
  startingParse.value = true
  canRetryParse.value = false
  parseError.value = ''
  extractionWarnings.value = []
  parseStartValues = { ...ocrResult.value }
  try {
    const parseResp = await parseResume(resumeId.value)
    if (controller.signal.aborted) return
    ocrTaskId.value = parseResp.task_id
    for (let i = 0; i < POLL_MAX_TIMES; i += 1) {
      if (controller.signal.aborted || (await readOcrResult())) return

      if (i < POLL_MAX_TIMES - 1) {
        await sleep(POLL_INTERVAL_MS)
      }
    }

    ElMessage.info('识别仍在运行，可稍后点击“查询识别结果”')
  } catch (error) {
    canRetryParse.value = !ocrTaskId.value
    if (!controller.signal.aborted)
      parseError.value = apiErrorMessage(error, '简历处理失败，请稍后重试')
  } finally {
    startingParse.value = false
  }
}

const resumeExtensions = ['.doc', '.docx', '.pdf']
const handleUploadResume = async (options: UploadRequestOptions): Promise<void> => {
  if (!resumeExtensions.some((ext) => options.file.name.toLowerCase().endsWith(ext))) {
    ElMessage.warning('请选择 Word（.doc、.docx）或 PDF（.pdf）简历')
    return
  }
  fullLoading.show('简历上传中...')
  try {
    const { resume } = await uploadResume(options.file)
    if (controller.signal.aborted) return
    if (!resume) throw new Error('简历上传失败，未返回简历信息')
    resumeId.value = resume.id
    resumeFileName.value = resume.file_path
  } catch (error) {
    if (!controller.signal.aborted) ElMessage.error(apiErrorMessage(error, '简历上传失败'))
    return
  } finally {
    if (!controller.signal.aborted) fullLoading.hide()
  }
  await startResumeParse()
}

const createCandidateFunc = async (): Promise<void> => {
  if (submitting.value) return
  formSubmitted.value = true
  if (!selectedPosition.value) {
    ElMessage.warning('请选择职位')
    return
  }

  if (!resumeId.value) {
    ElMessage.warning('请先上传简历')
    return
  }

  const name = ocrResult.value.name?.trim()
  const email = ocrResult.value.email?.trim()
  const validationError = candidateNameError(name) || candidateEmailError(email)
  if (validationError || !name || !email) {
    ElMessage.warning(validationError || '请填写候选人姓名和邮箱')
    return
  }
  // 同一份简历与岗位沿用提交编号，响应丢失后重试可取得之前的回执。
  const source = JSON.stringify([resumeId.value, selectedPosition.value])
  const submissionId = submissionIds.get(source) ?? newSubmissionId()
  submissionIds.set(source, submissionId)
  const candidateData: CandidateCreateData = {
    ...ocrResult.value,
    submission_id: submissionId,
    name,
    email,
    position_id: selectedPosition.value,
    resume_id: resumeId.value,
  }

  submitting.value = true
  fullLoading.show('候选人创建中...')
  try {
    await createCandidate(candidateData)
    ElMessage.success('候选人创建成功')
    router.push({ name: 'candidates' })
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '候选人创建失败'))
  } finally {
    submitting.value = false
    fullLoading.hide()
  }
}
</script>

<style scoped>
.entry-heading {
  margin-bottom: 24px;
}
.content-area {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
  gap: 20px;
  align-items: start;
}
.entry-section-title {
  padding: 16px 20px;
  border-bottom: 1px solid var(--workspace-border);
  font-size: 16px;
  font-weight: 650;
  color: var(--workspace-ink);
}
.resume-panel {
  position: sticky;
  top: 0;
}
.pdf-viewer {
  height: clamp(400px, 68vh, 840px);
  display: flex;
  align-items: stretch;
}
.upload-demo {
  width: 100%;
  align-self: center;
  padding: 24px;
}
.upload-demo :deep(.el-upload-dragger) {
  border-color: var(--el-color-primary-light-5);
  background: var(--workspace-subtle);
  padding: 48px 16px;
}
.upload-demo :deep(.el-icon--upload) {
  color: var(--workspace-accent);
}
.upload-demo :deep(.el-upload__tip) {
  color: var(--workspace-muted);
  text-align: center;
}
.resume-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 16px;
  padding: 20px;
}
.resume-fields :deep(.el-form-item:nth-child(n + 8)),
.resume-fields :deep(.el-form-item:first-child) {
  grid-column: 1/-1;
}
.parse-notice {
  margin: 16px;
  width: auto;
}
.back-link {
  color: var(--workspace-muted);
}
@media (max-width: 950px) {
  .content-area {
    grid-template-columns: minmax(0, 1fr);
  }
  .resume-panel {
    position: static;
  }
  .pdf-viewer {
    height: auto;
    min-height: 220px;
  }
  .pdf-viewer:has(.resume-preview) {
    height: 58vh;
  }
}
@media (max-width: 540px) {
  .resume-fields {
    grid-template-columns: minmax(0, 1fr);
    padding: 16px;
  }
}
</style>
