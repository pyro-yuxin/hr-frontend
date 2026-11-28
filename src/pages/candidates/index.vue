<template>
  <div class="workspace-page recruitment-page">
    <WorkspaceHeading title="候选人管理">
      <router-link v-if="userStore.canManageRecruitment" to="/candidates/add">
        <el-button type="primary" :icon="Plus">添加候选人</el-button>
      </router-link>
    </WorkspaceHeading>
    <div class="content-panel recruitment-list">
      <nav class="recruitment-filters" aria-label="按招聘阶段筛选">
        <button type="button" :aria-pressed="statusFilter === ''" @click="selectStatus('')">
          全部投递
        </button>
        <button
          v-for="status in statusOptions"
          :key="status"
          type="button"
          :aria-pressed="statusFilter === status"
          @click="selectStatus(status)"
        >
          {{ status }}
        </button>
      </nav>
      <form
        class="recruitment-search"
        role="search"
        aria-label="查询候选人"
        @submit.prevent="changeFilter"
      >
        <el-input
          v-model="searchText"
          class="recruitment-keyword candidate-keyword"
          clearable
          :prefix-icon="Search"
          maxlength="100"
          placeholder="搜索姓名、邮箱、手机号或职位"
          aria-label="候选人关键词"
          @clear="changeFilter"
        />
        <el-button native-type="submit">查询</el-button>
        <el-button v-if="hasFilters" link class="reset-filters" @click="resetFilters"
          >清除筛选</el-button
        >
        <router-link v-if="focusId" class="recruitment-back-link" :to="{ name: 'candidates' }"
          >查看全部投递</router-link
        >
      </form>
      <el-table v-loading="loading" :data="candidates" row-key="id" class="recruitment-table">
        <el-table-column label="候选人" min-width="185">
          <template #default="{ row }">
            <button
              type="button"
              class="recruitment-person"
              :aria-label="'查看' + row.name + '的详情'"
              @click="showDetails(row)"
            >
              <PersonCell :name="row.name" :secondary="row.highest_education || undefined" />
            </button>
          </template>
        </el-table-column>
        <el-table-column label="应聘职位 / 部门" min-width="235">
          <template #default="{ row }">
            <span class="recruitment-position-name" :title="row.position.title">{{
              row.position.title
            }}</span>
            <div v-if="row.position.department" class="recruitment-subline">
              <DepartmentIcon :name="row.position.department.name" label />
            </div>
          </template>
        </el-table-column>
        <el-table-column label="联系方式" min-width="220">
          <template #default="{ row }">
            <span class="recruitment-contact">{{ row.phone_number || '未填写手机号' }}</span>
            <span class="recruitment-secondary recruitment-email" :title="row.email">{{
              row.email
            }}</span>
          </template>
        </el-table-column>
        <el-table-column label="招聘阶段" width="132">
          <template #default="{ row }">
            <span class="recruitment-state" :data-status="row.status">{{
              row.status || '未记录'
            }}</span>
            <span
              v-if="
                !row.screened_by_id && [S.SCREENING_PASSED, S.SCREENING_FAILED].includes(row.status)
              "
              class="recruitment-secondary recruitment-review"
              >待 HR 复核</span
            >
          </template>
        </el-table-column>
        <el-table-column label="操作" width="218" fixed="right">
          <template #default="{ row }">
            <div class="recruitment-actions" role="group" :aria-label="row.name + '的操作'">
              <el-button
                size="small"
                plain
                :disabled="!row.allowed_statuses?.length"
                @click="openStatusDialog(row)"
                >修改状态</el-button
              >
              <el-button link @click="showResume(row)">简历</el-button>
              <el-dropdown trigger="click" popper-class="recruitment-menu">
                <button
                  type="button"
                  class="recruitment-more"
                  :aria-label="row.name + '的更多操作'"
                >
                  <el-icon aria-hidden="true"><MoreFilled /></el-icon>
                </button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item :icon="View" @click="showDetails(row)"
                      >查看详情</el-dropdown-item
                    >
                    <el-dropdown-item
                      v-if="row.can_manage"
                      :icon="EditPen"
                      @click="editCandidate(row)"
                      >编辑资料</el-dropdown-item
                    >
                    <el-dropdown-item :icon="DataAnalysis" @click="scoreCandidate = row"
                      >AI评分</el-dropdown-item
                    >
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
        <template #empty
          ><ListEmpty
            v-if="!loading"
            :message="hasFilters ? '没有符合筛选条件的投递' : '暂无候选人投递'"
        /></template>
      </el-table>
      <div class="recruitment-footer">
        <span class="recruitment-total" aria-live="polite"
          >共 <strong>{{ total }}</strong> 份投递</span
        >
        <el-pagination
          layout="prev, pager, next"
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
        />
      </div>
    </div>
    <CandidateEditor
      v-model="editorVisible"
      :candidate="editingCandidate"
      @saved="fetchCandidates"
    />
    <el-dialog v-model="resumeVisible" title="候选人简历" width="75%" destroy-on-close>
      <ResumePreview v-if="resumeVisible" style="height: 70vh" :file-name="resumeFileName" />
    </el-dialog>

    <el-dialog
      v-model="detailsDialogVisible"
      title="候选人详情"
      width="min(800px, 92vw)"
      top="6vh"
      destroy-on-close
    >
      <CandidateDetails v-if="selectedCandidate" :candidate="selectedCandidate">
        <template #status>
          <el-tag :type="getStatusTagType(selectedCandidate.status || '')">{{
            selectedCandidate.status
          }}</el-tag>
        </template>
      </CandidateDetails>
      <InterviewRecovery
        v-if="selectedCandidate?.can_manage"
        :candidate="selectedCandidate"
        @updated="
          () => {
            detailsDialogVisible = false
            fetchCandidates()
          }
        "
      />
      <template #footer>
        <el-button @click="detailsDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <CandidateScoreDialog
      v-if="scoreCandidate"
      :key="scoreCandidate.id"
      :candidate="scoreCandidate"
      @close="scoreCandidate = null"
    />

    <el-dialog
      v-model="statusDialogVisible"
      title="修改候选人状态"
      width="520px"
      :show-close="!statusSubmitting"
      :close-on-click-modal="!statusSubmitting"
      :close-on-press-escape="!statusSubmitting"
    >
      <el-alert
        v-if="statusError"
        class="mb-4"
        type="error"
        :title="statusError"
        show-icon
        :closable="false"
      />
      <el-form :model="statusForm" label-width="100px">
        <el-form-item label="当前状态">
          <el-tag
            v-if="statusCandidate"
            :type="getStatusTagType(statusCandidate.status as string)"
            >{{ statusCandidate.status }}</el-tag
          >
        </el-form-item>

        <el-form-item label="目标状态" required>
          <el-select v-model="statusForm.status" placeholder="请选择目标状态" style="width: 100%">
            <el-option
              v-for="s in statusCandidate?.allowed_statuses"
              :key="s"
              :label="s"
              :value="s"
            />
          </el-select>
        </el-form-item>

        <el-form-item
          v-if="statusForm.status === '待面试' || statusForm.status === '初筛通过'"
          :label="statusForm.status === '初筛通过' ? '邀请建议时间' : '面试时间'"
          required
        >
          <el-date-picker
            v-model="statusForm.scheduled_time"
            type="datetime"
            placeholder="请选择面试时间"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item
          v-if="statusForm.status === '面试未通过' || statusForm.status === '面试通过'"
          label="面试评价"
          required
        >
          <el-input
            v-model="statusForm.feedback"
            type="textarea"
            :rows="3"
            placeholder="请填写实际面试表现、结论及依据"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button :disabled="statusSubmitting" @click="statusDialogVisible = false"
            >取消</el-button
          >
          <el-button type="primary" :loading="statusSubmitting" @click="submitStatus">{{
            statusForm.status === '初筛通过' ? '确认初筛并发送邀请' : '确认'
          }}</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import PersonCell from '@/components/common/PersonCell.vue'
import { DataAnalysis, EditPen, MoreFilled, Plus, Search, View } from '@element-plus/icons-vue'
import DepartmentIcon from '@/components/organization/DepartmentIcon.vue'
import '@/styles/recruitment/index.css'
import ListEmpty from '@/components/common/ListEmpty.vue'
import WorkspaceHeading from '@/components/common/WorkspaceHeading.vue'
import { ref, onMounted, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getCandidates, updateCandidateStatus } from '@/apis/candidate/api'
import type { Candidate } from '@/apis/candidate/api'
import CandidateScoreDialog from './components/CandidateScoreDialog.vue'
import { CandidateStatusEnum } from '@/apis/candidate/api'
import { apiErrorMessage } from '@/apis/common/request'
import { confirmAction } from '@/utils/common/confirmAction'
import { formatBeijingTime } from '@/utils/common/date'
import ResumePreview from '@/components/resume/ResumePreview.vue'
import CandidateDetails from './components/CandidateDetails.vue'
import InterviewRecovery from './components/InterviewRecovery.vue'
import CandidateEditor from './components/CandidateEditor.vue'
import { useUserStore } from '@/stores/user/store'

const userStore = useUserStore()
const route = useRoute()
const focusId = computed(() =>
  typeof route.query.candidate_id === 'string' ? route.query.candidate_id : undefined,
)
const candidates = ref<Candidate[]>([])
const page = ref(1)
const pageSize = 10
const total = ref(0)
const loading = ref(false)
const statusFilter = ref<CandidateStatusEnum | ''>('')
const searchText = ref('')
const keyword = ref('')
const hasFilters = computed(() => !!(searchText.value || statusFilter.value))
function selectStatus(status: CandidateStatusEnum | '') {
  statusFilter.value = status
  changeFilter()
}
function resetFilters() {
  searchText.value = ''
  statusFilter.value = ''
  changeFilter()
}
const editorVisible = ref(false)
const editingCandidate = ref<Candidate | null>(null)
function editCandidate(candidate: Candidate) {
  editingCandidate.value = candidate
  editorVisible.value = true
}
function changeFilter() {
  keyword.value = searchText.value.trim()
  if (page.value !== 1) page.value = 1
  else void fetchCandidates()
}
const resumeFileName = ref('')
const resumeVisible = ref(false)

const showResume = (candidate: Candidate) => {
  resumeFileName.value = candidate.resume.file_path
  resumeVisible.value = true
}

const detailsDialogVisible = ref(false)
const selectedCandidate = ref<Candidate | null>(null)

const showDetails = (candidate: Candidate) => {
  selectedCandidate.value = candidate
  detailsDialogVisible.value = true
}

// 修改状态
const statusDialogVisible = ref(false)
const statusSubmitting = ref(false)
const statusError = ref('')
const statusCandidate = ref<Candidate | null>(null)
const statusForm = ref<{
  status: CandidateStatusEnum | ''
  scheduled_time: Date | null
  feedback: string
}>({
  status: '',
  scheduled_time: null,
  feedback: '',
})

const S = CandidateStatusEnum
const statusOptions = [
  S.APPLICATION,
  S.SCREENING_PASSED,
  S.WAITING_FOR_INTERVIEW,
  S.INTERVIEW_PASSED,
  S.HIRED,
  S.SCREENING_FAILED,
  S.INTERVIEW_REJECTED,
  S.REFUSED_INTERVIEW,
  S.REJECTED,
]
const openStatusDialog = (candidate: Candidate) => {
  statusCandidate.value = candidate
  statusForm.value = {
    status: '',
    scheduled_time: null,
    feedback: '',
  }
  statusDialogVisible.value = true
  statusError.value = ''
}

const submitStatus = async () => {
  if (!statusCandidate.value || statusSubmitting.value) return
  if (!statusForm.value.status) {
    ElMessage.error('请选择目标状态')
    return
  }
  if (
    [S.WAITING_FOR_INTERVIEW, S.SCREENING_PASSED].includes(statusForm.value.status) &&
    !statusForm.value.scheduled_time
  ) {
    ElMessage.error('请选择面试时间')
    return
  }
  if (
    [S.INTERVIEW_PASSED, S.INTERVIEW_REJECTED].includes(statusForm.value.status) &&
    !statusForm.value.feedback.trim()
  ) {
    ElMessage.error('请填写面试评价')
    return
  }

  try {
    statusSubmitting.value = true
    statusError.value = ''
    const candidate = statusCandidate.value
    const payload = {
      status: statusForm.value.status,
      scheduled_time: statusForm.value.scheduled_time?.toISOString(),
      feedback: statusForm.value.feedback.trim() || null,
    }
    const invite = payload.status === S.SCREENING_PASSED
    let message = `将「${candidate.name}」在「${candidate.position.title}」的投递从「${candidate.status}」更新为「${payload.status}」。`
    if (invite) message += `将向 ${candidate.email} 发送面试邀请。`
    if ((invite || payload.status === S.WAITING_FOR_INTERVIEW) && payload.scheduled_time)
      message += `${invite ? '建议时间' : '面试时间'}：${formatBeijingTime(payload.scheduled_time)}（北京时间）。`
    if (!(await confirmAction('核对候选人状态', message, invite ? '确认并发送邀请' : '确认变更')))
      return
    const result = await updateCandidateStatus(candidate.id, payload)
    const receipt = [result.invitation_message, result.cancellation_message]
      .filter(Boolean)
      .join(' ')
    if (receipt) ElMessage.info(receipt)
    else ElMessage.success('状态修改成功')
    statusDialogVisible.value = false
    await fetchCandidates()
  } catch (e) {
    statusError.value = apiErrorMessage(e, '状态修改失败')
  } finally {
    statusSubmitting.value = false
  }
}

let candidateRequestId = 0
const fetchCandidates = async () => {
  const requestId = ++candidateRequestId
  loading.value = true
  try {
    const response = await getCandidates({
      candidate_id: focusId.value,
      keyword: keyword.value || undefined,
      page: page.value,
      size: pageSize,
      status: statusFilter.value || undefined,
    })
    if (requestId !== candidateRequestId) return
    candidates.value = response.candidates
    total.value = response.total
  } catch (error) {
    if (requestId === candidateRequestId)
      ElMessage.error(apiErrorMessage(error, '获取候选人列表失败'))
  } finally {
    if (requestId === candidateRequestId) loading.value = false
  }
}

// 详情和状态确认弹窗沿用招聘阶段对应的提示色。
const getStatusTagType = (status: string): string => {
  switch (status) {
    case '已投递':
      return 'info'
    case '初筛未通过':
      return 'danger'
    case '初筛通过':
      return 'success'
    case '待面试':
      return 'warning'
    case '拒绝面试':
      return 'info'
    case '面试通过':
      return 'success'
    case '面试未通过':
      return 'danger'
    case '已入职':
      return 'success'
    case '已拒绝':
      return 'danger'
    default:
      return 'info'
  }
}

const scoreCandidate = ref<Candidate | null>(null)

watch(page, fetchCandidates)
watch(focusId, () => {
  statusFilter.value = ''
  searchText.value = ''
  changeFilter()
})
onMounted(fetchCandidates)
</script>
