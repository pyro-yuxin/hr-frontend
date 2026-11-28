<template>
  <section class="workspace-page organization-page">
    <OrganizationHeading
      title="HR 管理"
      :icon="Key"
      tone="amber"
      :count="rows.length"
      unit="位 HR"
      :loading="loading"
    >
      <div v-if="store.isSuperUser" class="page-actions">
        <el-button @click="$router.push({ name: 'employees' })">从员工中添加 HR</el-button>
        <el-button
          type="primary"
          :icon="Plus"
          @click="$router.push({ name: 'employees', query: { invite: 'hr' } })"
        >
          邀请新 HR
        </el-button>
      </div>
    </OrganizationHeading>

    <el-alert
      v-if="error"
      :title="error"
      type="error"
      show-icon
      :closable="false"
      class="list-error"
    />
    <div v-loading="loading" class="org-directory">
      <article v-for="hr in rows" :key="hr.id" class="org-card hr-card">
        <div class="org-card-body">
          <div class="hr-card-heading">
            <PersonCell :name="hr.realname" :secondary="hr.username" />
            <el-tag type="warning" size="small">HR</el-tag>
          </div>
          <p class="hr-email">
            <el-icon><Message /></el-icon><span :title="hr.email">{{ hr.email }}</span>
          </p>
          <dl class="hr-scope">
            <div>
              <dt>所属部门</dt>
              <dd>
                <DepartmentIcon v-if="hr.department" :name="hr.department.name" label /><span v-else
                  >未分配</span
                >
              </dd>
            </div>
            <div>
              <dt>管辖部门</dt>
              <dd class="department-chips">
                <DepartmentIcon
                  v-for="dept in hr.managed_departments"
                  :key="dept.id"
                  :name="dept.name"
                  label
                />
                <span v-if="!hr.managed_departments?.length" class="scope-empty">暂未指派</span>
              </dd>
            </div>
          </dl>
        </div>
        <footer v-if="store.isSuperUser" class="org-card-footer">
          <el-button type="primary" link :icon="Connection" @click="openAssign(hr)"
            >指派部门</el-button
          >
          <RevokeHrButton :employee="hr" @revoked="fetchHRList" />
        </footer>
      </article>
      <ListEmpty v-if="!loading && !error && !rows.length" class="org-empty" message="暂无 HR" />
    </div>

    <el-dialog
      v-model="assignVisible"
      title="指派负责部门"
      width="min(520px, 94vw)"
      :close-on-click-modal="!assignSubmitting"
      :close-on-press-escape="!assignSubmitting"
      :show-close="!assignSubmitting"
    >
      <div class="mb-3 form-hint" v-if="selectedHR">
        {{ selectedHR.realname }}（{{ selectedHR.email }}）
      </div>

      <el-select
        v-model="selectedDepartmentIds"
        multiple
        filterable
        class="w-full"
        placeholder="请选择部门"
        aria-label="负责部门"
        :loading="departmentsLoading"
        :disabled="departmentsLoading || assignSubmitting || !departmentsReady"
      >
        <el-option v-for="d in departments" :key="d.id" :label="d.name" :value="d.id" />
      </el-select>
      <p class="form-hint">HR 只能管理指派部门内的候选人；清空选择将取消全部管辖部门。</p>

      <template #footer>
        <div class="dialog-footer">
          <el-button :disabled="assignSubmitting" @click="assignVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="assignSubmitting"
            :disabled="!departmentsReady"
            @click="submitAssign"
            >确认指派</el-button
          >
        </div>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import DepartmentIcon from '@/components/organization/DepartmentIcon.vue'
import PersonCell from '@/components/common/PersonCell.vue'
import RevokeHrButton from '@/components/organization/RevokeHrButton.vue'
import ListEmpty from '@/components/common/ListEmpty.vue'
import OrganizationHeading from '@/components/organization/OrganizationHeading.vue'
import { Key } from '@element-plus/icons-vue'
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Message, Connection, Plus } from '@element-plus/icons-vue'
import { apiErrorMessage } from '@/apis/common/request'
import { confirmAction } from '@/utils/common/confirmAction'
import {
  assignDepartments,
  getAllDepartments,
  type AssignDepartmentsSchema,
  getHRList,
} from '@/apis/user/api'
import { useUserStore, type User, type Department } from '@/stores/user/store'
const store = useUserStore()

const loading = ref(false)
const rows = ref<User[]>([])
const error = ref('')

const assignVisible = ref(false)
const assignSubmitting = ref(false)
const selectedHR = ref<User | null>(null)
const departments = ref<Department[]>([])
const departmentsLoading = ref(false)
const departmentsReady = ref(false)
const selectedDepartmentIds = ref<string[]>([])

const openAssign = async (hr: User) => {
  selectedHR.value = hr

  selectedDepartmentIds.value = (hr.managed_departments || [])
    .map((d) => d.id)
    .filter((id): id is string => !!id)

  assignVisible.value = true

  await fetchDepartments()
}

const fetchDepartments = async () => {
  departmentsLoading.value = true
  departmentsReady.value = false
  try {
    const res = await getAllDepartments()
    departments.value = res.departments || []
    departmentsReady.value = true
  } catch (e) {
    ElMessage.error(apiErrorMessage(e, '获取部门列表失败'))
  } finally {
    departmentsLoading.value = false
  }
}

const fetchHRList = async () => {
  loading.value = true
  error.value = ''
  try {
    const res = await getHRList()
    rows.value = res.hrs || []
  } catch (e) {
    error.value = apiErrorMessage(e, '获取 HR 列表失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

const submitAssign = async () => {
  if (!selectedHR.value || assignSubmitting.value || !departmentsReady.value) return

  const payload: AssignDepartmentsSchema = {
    hr_id: selectedHR.value.id,
    department_ids: [...selectedDepartmentIds.value],
  }

  assignSubmitting.value = true
  try {
    const scope = departments.value
      .filter((dept) => payload.department_ids.includes(dept.id))
      .map((dept) => dept.name)
    const hr = selectedHR.value.realname
    const message = scope.length
      ? `将「${hr}」的 HR 管辖范围更新为：${scope.join('、')}。`
      : `清空「${hr}」的管辖范围？该员工将失去所有部门的 HR 管理权限。`
    if (!(await confirmAction('变更管辖部门', message, scope.length ? '确认指派' : '清空范围')))
      return
    await assignDepartments(payload)
    ElMessage.success('指派成功')
    assignVisible.value = false
    await fetchHRList()
  } catch (e) {
    ElMessage.error(apiErrorMessage(e, '指派失败'))
  } finally {
    assignSubmitting.value = false
  }
}

onMounted(async () => {
  await fetchHRList()
})
</script>

<style scoped>
.hr-card-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.hr-card-heading > .el-tag {
  flex-shrink: 0;
}
.hr-card-heading :deep(.person-initial) {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  background: #fff3da;
  color: #99702a;
  font-size: 18px;
}
.hr-card-heading :deep(.person-label strong) {
  font-size: 16px;
}
.hr-card-heading :deep(.person-cell) {
  flex: 1;
}
.hr-email {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 20px 0;
  font-size: 13px;
  color: #7c889b;
}
.hr-email span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.hr-email .el-icon {
  flex-shrink: 0;
}
.hr-scope {
  margin: 0;
  border-top: 1px solid #edf0f5;
  padding-top: 18px;
  display: grid;
  gap: 16px;
}
.hr-scope > div {
  display: grid;
  grid-template-columns: 62px 1fr;
  gap: 8px;
  align-items: start;
}
.hr-scope dt {
  color: #8490a3;
  font-size: 12px;
  line-height: 28px;
}
.hr-scope dd {
  margin: 0;
  min-width: 0;
}
.department-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.scope-empty {
  line-height: 28px;
  color: #8490a3;
  font-size: 12px;
}
.list-error {
  margin-bottom: 20px;
}
</style>
