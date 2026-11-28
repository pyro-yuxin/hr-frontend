<template>
  <div class="workspace-page recruitment-page">
    <WorkspaceHeading title="职位管理">
      <el-button
        v-if="userStore.canSubmitRecruitmentRequest"
        type="primary"
        :icon="Plus"
        @click="openEditor()"
      >
        申请招聘职位
      </el-button>
    </WorkspaceHeading>
    <div class="content-panel recruitment-list">
      <nav class="recruitment-filters" aria-label="按招聘状态筛选">
        <button type="button" :aria-pressed="stateFilter === ''" @click="selectState('')">
          全部职位
        </button>
        <button
          v-for="(label, key) in stateLabels"
          :key="key"
          type="button"
          :aria-pressed="stateFilter === key"
          @click="selectState(key)"
        >
          {{ label }}
        </button>
      </nav>
      <form
        class="recruitment-search"
        role="search"
        aria-label="查询职位"
        @submit.prevent="applyFilters"
      >
        <el-input
          v-model="searchText"
          class="recruitment-keyword"
          :prefix-icon="Search"
          clearable
          maxlength="100"
          aria-label="职位名称"
          placeholder="搜索职位名称"
          @clear="applyFilters"
        />
        <el-select
          v-model="departmentFilter"
          class="recruitment-department"
          clearable
          filterable
          placeholder="全部部门"
          aria-label="所属部门"
          @change="applyFilters"
        >
          <el-option
            v-for="dept in departments"
            :key="dept.id"
            :value="dept.id"
            :label="dept.name"
          />
        </el-select>
        <el-button native-type="submit">查询</el-button>
        <el-button v-if="hasFilters" link class="reset-filters" @click="resetFilters"
          >清除筛选</el-button
        >
        <router-link v-if="focusId" class="recruitment-back-link" :to="{ name: 'positions' }"
          >查看全部职位</router-link
        >
      </form>
      <el-table v-loading="loading" :data="positions" row-key="id" class="recruitment-table">
        <el-table-column label="职位 / 部门" min-width="245">
          <template #default="{ row }">
            <button
              type="button"
              class="recruitment-title"
              :title="row.title"
              @click="details = row"
            >
              {{ row.title }}
            </button>
            <div class="recruitment-subline">
              <DepartmentIcon v-if="row.department" :name="row.department.name" label />
              <span v-else class="recruitment-muted">未分配部门</span>
              <router-link
                v-if="row.recruitment_status === 'open'"
                :to="{ name: 'career', params: { id: row.id } }"
                target="_blank"
                rel="noopener"
                class="recruitment-public-link"
                :aria-label="row.title + '的投递页面（新窗口）'"
              >
                投递页面 <el-icon aria-hidden="true"><TopRight /></el-icon>
              </router-link>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="招聘状态" width="123">
          <template #default="{ row }">
            <span class="recruitment-state" :data-status="row.recruitment_status">{{
              statusLabel(row)
            }}</span>
          </template>
        </el-table-column>
        <el-table-column label="月薪 / 元" min-width="175">
          <template #default="{ row }">
            <span class="recruitment-salary">{{ salaryText(row) }}</span>
            <span class="recruitment-secondary">招聘 {{ row.recruitment_count }} 人</span>
          </template>
        </el-table-column>
        <el-table-column label="任职条件" min-width="125">
          <template #default="{ row }">
            <span>{{ row.education }}</span>
            <span class="recruitment-secondary">{{
              row.work_year ? row.work_year + ' 年经验' : '经验不限'
            }}</span>
          </template>
        </el-table-column>
        <el-table-column label="招聘协作" min-width="160">
          <template #default="{ row }">
            <span class="recruitment-collaborator"
              ><span>面试官</span>{{ row.interviewer?.realname || '待指定' }}</span
            >
            <span class="recruitment-collaborator recruitment-secondary"
              ><span>发布 HR</span>{{ row.publisher?.realname || '待发布' }}</span
            >
          </template>
        </el-table-column>
        <el-table-column
          v-if="userStore.canManageRecruitment || userStore.isHiringManager"
          label="操作"
          width="182"
          fixed="right"
        >
          <template #default="{ row }">
            <div class="recruitment-actions" role="group" :aria-label="row.title + '的操作'">
              <el-button
                v-if="row.can_manage && row.publication_status === 'draft'"
                size="small"
                plain
                :disabled="!!busyId"
                @click="publish(row)"
                >发布职位</el-button
              >
              <el-button v-else-if="row.can_edit" size="small" plain @click="openEditor(row)"
                >编辑职位</el-button
              >
              <el-button v-else size="small" plain @click="details = row">查看详情</el-button>
              <el-dropdown
                v-if="row.can_edit || row.can_assign || row.can_manage"
                trigger="click"
                popper-class="recruitment-menu"
              >
                <button
                  type="button"
                  class="recruitment-more"
                  :aria-label="row.title + '的更多操作'"
                  :disabled="!!busyId"
                >
                  <el-icon aria-hidden="true"><MoreFilled /></el-icon>
                </button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item
                      v-if="row.can_edit && row.can_manage && row.publication_status === 'draft'"
                      :icon="EditPen"
                      @click="openEditor(row)"
                      >编辑职位</el-dropdown-item
                    >
                    <el-dropdown-item
                      v-if="row.can_assign"
                      :icon="UserIcon"
                      @click="openStaffing(row)"
                      >安排面试官</el-dropdown-item
                    >
                    <el-dropdown-item
                      v-if="row.can_manage && row.publication_status === 'published'"
                      :icon="row.is_open ? VideoPause : VideoPlay"
                      @click="toggleOpen(row)"
                      >{{ row.is_open ? '关闭招聘' : '开放招聘' }}</el-dropdown-item
                    >
                    <el-dropdown-item
                      v-if="row.can_edit"
                      :icon="Delete"
                      divided
                      class="recruitment-danger"
                      @click="remove(row)"
                      >删除职位</el-dropdown-item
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
            :message="hasFilters ? '没有符合筛选条件的职位' : '暂无招聘职位'"
        /></template>
      </el-table>
      <div class="recruitment-footer">
        <span class="recruitment-total" aria-live="polite"
          >共 <strong>{{ total }}</strong> 个职位</span
        >
        <el-pagination
          layout="prev, pager, next"
          v-model:current-page="page"
          :page-size="10"
          :total="total"
        />
      </div>
    </div>
    <el-dialog
      v-model="editorVisible"
      :title="editingId ? '编辑招聘条件' : '申请招聘职位'"
      width="760px"
      :show-close="!saving"
      :close-on-click-modal="!saving"
      :close-on-press-escape="!saving"
      destroy-on-close
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        @submit.prevent="submit"
      >
        <div class="position-form-grid">
          <el-form-item label="职位名称" prop="title"
            ><el-input
              v-model="form.title"
              maxlength="100"
              placeholder="例如：Python 后端开发工程师"
          /></el-form-item>
          <el-form-item v-if="!editingId" label="所属部门" prop="department_id">
            <el-input
              v-if="!userStore.isSuperUser"
              :model-value="userStore.user?.department?.name"
              readonly />
            <el-select
              v-else
              v-model="form.department_id"
              filterable
              placeholder="选择部门"
              class="w-full"
            >
              <el-option
                v-for="dept in departments"
                :key="dept.id"
                :label="dept.name"
                :value="dept.id" /></el-select
          ></el-form-item>
        </div>
        <div v-if="!editingId" class="position-form-grid">
          <el-form-item label="指定面试官" prop="interviewer_id">
            <RecruitmentMemberSelect
              v-model="form.interviewer_id"
              :department-id="form.department_id"
            />
          </el-form-item>
        </div>
        <el-form-item label="岗位职责"
          ><el-input
            v-model="form.description"
            type="textarea"
            :rows="3"
            maxlength="10000"
            placeholder="说明主要职责和工作内容"
        /></el-form-item>
        <el-form-item label="任职要求" prop="requirements"
          ><el-input
            v-model="form.requirements"
            type="textarea"
            :rows="4"
            maxlength="10000"
            placeholder="说明技能、经验和能力要求"
        /></el-form-item>
        <div class="position-form-grid">
          <el-form-item label="最低月薪（元）" prop="min_salary"
            ><el-input-number
              v-model="form.min_salary"
              :min="0"
              :max="100000000"
              :precision="0"
              :step="1000"
              class="w-full"
          /></el-form-item>
          <el-form-item label="最高月薪（元）" prop="max_salary"
            ><el-input-number
              v-model="form.max_salary"
              :min="0"
              :max="100000000"
              :precision="0"
              :step="1000"
              class="w-full"
          /></el-form-item>
          <el-form-item label="招聘人数"
            ><el-input-number
              v-model="form.recruitment_count"
              :min="1"
              :max="10000"
              :precision="0"
              class="w-full"
          /></el-form-item>
          <el-form-item label="经验要求（年）"
            ><el-input-number
              v-model="form.work_year"
              :min="0"
              :max="50"
              :precision="0"
              class="w-full"
          /></el-form-item>
          <el-form-item label="学历要求"
            ><el-select v-model="form.education" class="w-full"
              ><el-option
                v-for="value in Object.values(EducationEnum)"
                :key="value"
                :label="value"
                :value="value" /></el-select
          ></el-form-item>
          <el-form-item label="截止日期"
            ><el-date-picker
              v-model="form.deadline"
              type="date"
              value-format="YYYY-MM-DDTHH:mm:ss"
              placeholder="可留空"
              style="width: 100%"
          /></el-form-item>
        </div>
        <el-form-item v-if="canChangeOpenStatus" label="招聘状态"
          ><el-switch v-model="form.is_open" active-text="开放投递"
        /></el-form-item>
      </el-form>
      <template #footer
        ><el-button :disabled="saving" @click="editorVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submit">{{
          editingId ? '保存修改' : '提交给 HR'
        }}</el-button></template
      >
    </el-dialog>
    <el-dialog
      v-model="staffingVisible"
      title="安排面试官"
      width="560px"
      :close-on-click-modal="!saving"
      :show-close="!saving"
    >
      <p class="form-hint mb-4">调整后用于新的面试协商，已有面试保留原实际面试官。</p>
      <el-form label-position="top">
        <el-form-item label="默认面试官" required>
          <RecruitmentMemberSelect
            v-model="staffing.interviewer_id"
            :department-id="staffingPosition?.department.id"
            :initial-member="staffingPosition?.interviewer"
            @select="(member) => (staffingName = member.realname || member.username)"
          />
        </el-form-item>
      </el-form>
      <template #footer
        ><el-button :disabled="saving" @click="staffingVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveStaffing"
          >保存面试官</el-button
        ></template
      >
    </el-dialog>
    <el-dialog :model-value="!!details" title="职位详情" width="680px" @close="details = null">
      <div v-if="details" class="position-detail">
        <h2>{{ details.title }}</h2>
        <p class="form-hint">
          {{ details.department?.name }} · {{ salaryText(details) }} 元/月 ·
          {{ details.recruitment_count }} 人
        </p>
        <h3>岗位职责</h3>
        <p>{{ details.description || '暂未填写' }}</p>
        <h3>任职要求</h3>
        <p>{{ details.requirements || '暂未填写' }}</p>
        <h3>招聘条件</h3>
        <p>
          {{ details.education }} · {{ details.work_year }} 年经验 ·
          {{ statusLabel(details) }}
        </p>
        <p v-if="details.deadline" class="form-hint">
          截止日期：{{ details.deadline.slice(0, 10) }}
        </p>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import ListEmpty from '@/components/common/ListEmpty.vue'
import WorkspaceHeading from '@/components/common/WorkspaceHeading.vue'
import DepartmentIcon from '@/components/organization/DepartmentIcon.vue'
import '@/styles/recruitment/index.css'
import { computed, ref, reactive, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import {
  Delete,
  EditPen,
  MoreFilled,
  Plus,
  Search,
  TopRight,
  User as UserIcon,
  VideoPause,
  VideoPlay,
} from '@element-plus/icons-vue'
import { apiErrorMessage } from '@/apis/common/request'
import { confirmAction } from '@/utils/common/confirmAction'
import { getAllDepartments } from '@/apis/user/api'
import { useUserStore, type Department } from '@/stores/user/store'
import RecruitmentMemberSelect from '@/components/recruitment/RecruitmentMemberSelect.vue'
import {
  createPosition,
  getPositionList,
  deletePosition,
  updatePosition,
  updatePositionStatus,
  publishPosition,
  assignPositionStaffing,
  EducationEnum,
  type Position,
  type PositionListItem,
  type RecruitmentStatus,
  type PositionCreateData,
  type PositionUpdateData,
} from '@/apis/position/api'

const userStore = useUserStore()
const route = useRoute()
const focusId = computed(() =>
  typeof route.query.position_id === 'string' ? route.query.position_id : undefined,
)
const positions = ref<PositionListItem[]>([])
const departments = ref<Department[]>([])
const searchText = ref('')
const keyword = ref('')
const departmentFilter = ref('')
const stateFilter = ref<RecruitmentStatus | ''>('')
const stateLabels: Record<RecruitmentStatus, string> = {
  open: '招聘中',
  draft: '待 HR 发布',
  closed: '已关闭',
  expired: '已截止',
}
const statusLabel = (row: PositionListItem) => stateLabels[row.recruitment_status]
const hasFilters = computed(
  () => !!(searchText.value || departmentFilter.value || stateFilter.value),
)
function selectState(state: RecruitmentStatus | '') {
  stateFilter.value = state
  applyFilters()
}
function resetFilters() {
  searchText.value = ''
  departmentFilter.value = ''
  stateFilter.value = ''
  applyFilters()
}
const page = ref(1)
const total = ref(0)
const loading = ref(false)
const saving = ref(false)
const busyId = ref('')
const editorVisible = ref(false)
const editingId = ref('')
const originallyOpen = ref(false)
const details = ref<PositionListItem | null>(null)
const canChangeOpenStatus = ref(false)
const staffingVisible = ref(false)
const staffingPosition = ref<Position | null>(null)
const staffing = reactive({ interviewer_id: '' })
const staffingName = ref('')
const formRef = ref<FormInstance>()
const defaults = (): PositionCreateData & { is_open: boolean } => ({
  title: '',
  description: '',
  requirements: '',
  min_salary: 0,
  max_salary: 0,
  recruitment_count: 1,
  work_year: 0,
  education: EducationEnum.BenKe,
  is_open: false,
  interviewer_id: '',
  deadline: null,
  department_id: userStore.user?.department?.id,
})
const form = reactive(defaults())
const rules: FormRules = {
  title: [{ required: true, whitespace: true, message: '请输入职位名称', trigger: 'blur' }],
  department_id: [{ required: true, message: '请选择所属部门', trigger: 'change' }],
  requirements: [{ required: true, whitespace: true, message: '请输入任职要求', trigger: 'blur' }],
  min_salary: [{ required: true, message: '请输入最低月薪', trigger: 'blur' }],
  max_salary: [{ required: true, message: '请输入最高月薪', trigger: 'blur' }],
  interviewer_id: [{ required: true, message: '请选择面试官', trigger: 'change' }],
}
function editableFields(position: Position): PositionUpdateData {
  return {
    title: position.title,
    description: position.description,
    requirements: position.requirements,
    min_salary: position.min_salary,
    max_salary: position.max_salary,
    deadline: position.deadline,
    recruitment_count: position.recruitment_count,
    education: position.education,
    work_year: position.work_year,
    is_open: position.is_open,
  }
}
function salaryText(position: Position) {
  return position.min_salary == null || position.max_salary == null
    ? '面议'
    : `${position.min_salary.toLocaleString()} – ${position.max_salary.toLocaleString()}`
}
let requestId = 0
function applyFilters() {
  keyword.value = searchText.value.trim()
  if (page.value !== 1) page.value = 1
  else void fetchPositions()
}
watch(page, fetchPositions)
async function fetchPositions() {
  const current = ++requestId
  loading.value = true
  try {
    const data = await getPositionList({
      page: page.value,
      size: 10,
      position_id: focusId.value,
      keyword: keyword.value || undefined,
      department_id: departmentFilter.value || undefined,
      recruitment_status: stateFilter.value || undefined,
    })
    if (current !== requestId) return
    positions.value = data.positions
    total.value = data.total
  } catch (error) {
    if (current === requestId) ElMessage.error(apiErrorMessage(error, '获取职位失败'))
  } finally {
    if (current === requestId) loading.value = false
  }
}
function openEditor(position?: PositionListItem) {
  Object.assign(form, defaults(), position ? editableFields(position) : {})
  if (
    !position &&
    userStore.isSuperUser &&
    departments.value.length &&
    !departments.value.some((department) => department.id === form.department_id)
  ) {
    form.department_id = departments.value[0]?.id
  }
  editingId.value = position?.id || ''
  originallyOpen.value = position?.is_open ?? false
  canChangeOpenStatus.value = position?.publication_status === 'published' && position.can_manage
  editorVisible.value = true
}
watch(
  () => form.department_id,
  () => {
    if (!editingId.value) {
      form.interviewer_id = ''
    }
  },
)
function openStaffing(position: Position) {
  staffingPosition.value = position
  staffing.interviewer_id = position.interviewer?.id || ''
  staffingName.value = position.interviewer?.realname || position.interviewer?.username || ''
  staffingVisible.value = true
}
async function saveStaffing() {
  if (saving.value || !staffingPosition.value) return
  if (!staffing.interviewer_id) {
    ElMessage.warning('请选择面试官')
    return
  }
  saving.value = true
  try {
    const position = staffingPosition.value
    const interviewerId = staffing.interviewer_id
    if (interviewerId === position.interviewer?.id) {
      staffingVisible.value = false
      return
    }
    const message = `将「${position.title}」的默认面试官改为「${staffingName.value}」，用于后续面试安排。`
    if (!(await confirmAction('更换面试官', message, '确认更换'))) return
    await assignPositionStaffing(position.id, { interviewer_id: interviewerId })
    staffingVisible.value = false
    ElMessage.success('面试官已更新')
    await fetchPositions()
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '保存面试官失败'))
  } finally {
    saving.value = false
  }
}
async function publish(position: Position) {
  if (busyId.value) return
  const confirmed = await ElMessageBox.confirm(
    `确认发布“${position.title}”？面试官：${position.interviewer?.realname || '未配置'}。`,
    '核对招聘需求',
    { confirmButtonText: '确认发布', cancelButtonText: '取消' },
  )
    .then(() => true)
    .catch(() => false)
  if (!confirmed) return
  busyId.value = position.id
  try {
    await publishPosition(position.id)
    ElMessage.success('职位已发布')
    await fetchPositions()
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '发布失败'))
  } finally {
    busyId.value = ''
  }
}
async function submit() {
  if (saving.value) return
  saving.value = true
  try {
    if (!(await formRef.value?.validate().catch(() => false))) return
    if ((form.max_salary ?? 0) < (form.min_salary ?? 0)) {
      ElMessage.warning('最高月薪不能低于最低月薪')
      return
    }
    const { department_id, interviewer_id, is_open, ...fields } = form
    const data = {
      ...fields,
      title: form.title.trim(),
      requirements: form.requirements?.trim() || '',
    }
    const id = editingId.value
    if (id) {
      const statusChanged = is_open !== originallyOpen.value
      if (statusChanged && !(await confirmRecruitmentStatus(data.title, is_open))) return
      await updatePosition(id, statusChanged ? { ...data, is_open } : data)
    } else {
      await createPosition({ ...data, department_id, interviewer_id })
    }
    ElMessage.success(editingId.value ? '职位已更新' : '需求已提交，等待 HR 发布')
    editorVisible.value = false
    if (!editingId.value) page.value = 1
    await fetchPositions()
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '保存职位失败'))
  } finally {
    saving.value = false
  }
}
function confirmRecruitmentStatus(title: string, open: boolean) {
  const action = open ? '开放招聘' : '关闭招聘'
  const effect = open
    ? '候选人将可以通过职位链接投递简历。'
    : '职位链接将停止接收新投递，已有投递会保留。'
  return confirmAction(action, `为「${title}」${action}？${effect}`, action)
}
async function toggleOpen(position: Position) {
  if (busyId.value) return
  busyId.value = position.id
  try {
    const open = !position.is_open
    if (!(await confirmRecruitmentStatus(position.title, open))) return
    await updatePositionStatus(position.id, open)
    ElMessage.success(position.is_open ? '职位已关闭，历史投递已保留' : '职位已开放')
    await fetchPositions()
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '更新招聘状态失败'))
  } finally {
    busyId.value = ''
  }
}
async function remove(position: Position) {
  if (busyId.value) return
  const confirmed = await ElMessageBox.confirm(
    `确定删除“${position.title}”吗？已有投递的职位请使用关闭功能。`,
    '删除职位',
    { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
  )
    .then(() => true)
    .catch(() => false)
  if (!confirmed) return
  busyId.value = position.id
  try {
    await deletePosition(position.id)
    if (positions.value.length === 1 && page.value > 1) page.value -= 1
    ElMessage.success('职位已删除')
    await fetchPositions()
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '删除职位失败'))
  } finally {
    busyId.value = ''
  }
}
watch(focusId, () => {
  searchText.value = ''
  departmentFilter.value = ''
  stateFilter.value = ''
  applyFilters()
})
onMounted(async () => {
  void fetchPositions()
  try {
    departments.value = (await getAllDepartments()).departments ?? []
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '获取部门失败'))
  }
})
</script>

<style scoped>
.position-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 20px;
}
.position-detail h2 {
  font-size: 22px;
  font-weight: 650;
  margin-bottom: 8px;
}
.position-detail h3 {
  font-size: 14px;
  font-weight: 650;
  margin: 24px 0 8px;
}
.position-detail p {
  white-space: pre-wrap;
  line-height: 1.8;
}
@media (max-width: 600px) {
  .position-form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
