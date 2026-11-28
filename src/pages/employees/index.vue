<template>
  <div class="workspace-page organization-page">
    <OrganizationHeading
      title="员工管理"
      :icon="UserFilled"
      tone="indigo"
      :count="total"
      unit="位员工"
      :loading="loading"
    >
      <el-button v-if="userStore.isSuperUser" type="primary" @click="entryVisible = true">
        <el-icon class="mr-1"><Plus /></el-icon>
        新建员工账号
      </el-button>
    </OrganizationHeading>

    <div class="content-panel">
      <form class="table-toolbar employee-search" @submit.prevent="applySearch">
        <el-input
          v-model="searchText"
          placeholder="姓名、用户名、邮箱或手机号"
          aria-label="搜索员工"
          clearable
          maxlength="100"
          :prefix-icon="Search"
          @clear="applySearch"
        />
        <el-select
          v-model="selectedDepartmentId"
          placeholder="全部部门"
          filterable
          clearable
          aria-label="按部门筛选"
          @change="onDepartmentChange"
        >
          <el-option
            v-for="dept in departments"
            :key="dept.id"
            :label="dept.name"
            :value="dept.id"
          />
        </el-select>
        <el-button native-type="submit" type="primary" plain>查询</el-button>
      </form>

      <!-- Employee Table -->
      <el-table v-loading="loading" :data="employeeList" style="width: 100%">
        <el-table-column label="员工" min-width="175"
          ><template #default="{ row }">
            <PersonCell :name="row.realname" :secondary="row.username" /> </template
        ></el-table-column>
        <el-table-column show-overflow-tooltip label="联系方式" min-width="230"
          ><template #default="{ row }">
            <span>{{ row.email }}</span>
            <div class="form-hint">{{ row.phone_number || '未填写手机号' }}</div>
          </template></el-table-column
        >
        <el-table-column label="所属部门" min-width="150"
          ><template #default="{ row }"
            ><DepartmentIcon v-if="row.department" :name="row.department.name" label /><span v-else
              >未分配</span
            ></template
          ></el-table-column
        >
        <el-table-column label="系统角色" min-width="155">
          <template #default="{ row }"><EmployeeRoleTags :user="row" /></template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="scope">
            <el-tag v-if="scope.row.status === 'ACTIVE'" type="success">正常</el-tag>
            <el-tag v-else-if="scope.row.status === 'BLOCKED'" type="danger">被禁用</el-tag>
            <el-tag v-else type="info">离职</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="250" fixed="right">
          <template #default="{ row }">
            <div class="org-row-actions">
              <el-button
                v-if="!row.is_superuser || userStore.isSuperUser"
                type="primary"
                link
                :icon="EditPen"
                @click="openEditor(row)"
                >编辑</el-button
              >
              <el-button
                v-if="
                  userStore.isSuperUser &&
                  row.status === 'ACTIVE' &&
                  !row.is_hr &&
                  !row.is_superuser
                "
                type="primary"
                link
                @click="openGrantDialog(row)"
                >设为 HR</el-button
              >
              <el-button
                v-if="
                  userStore.isSuperUser && row.needs_initial_password && row.status === 'ACTIVE'
                "
                type="primary"
                link
                @click="openActivation(row)"
                >开通账号</el-button
              >
              <RevokeHrButton
                v-if="userStore.isSuperUser"
                :employee="row"
                @revoked="fetchEmployees"
              />
              <el-dropdown
                v-if="userStore.isSuperUser && !row.is_superuser"
                trigger="click"
                @command="(command: string) => handleAction(row, command)"
              >
                <el-button text :loading="actionId === row.id">更多</el-button>
                <template #dropdown
                  ><el-dropdown-menu>
                    <el-dropdown-item v-if="row.status !== 'ACTIVE'" command="ACTIVE"
                      >恢复正常</el-dropdown-item
                    >
                    <el-dropdown-item v-if="row.status === 'ACTIVE'" command="BLOCKED"
                      >禁用账号</el-dropdown-item
                    >
                    <el-dropdown-item v-if="row.status !== 'RESIGNED'" command="RESIGNED"
                      >标记离职</el-dropdown-item
                    >
                    <el-dropdown-item
                      v-if="!row.is_hr && !row.is_hiring_manager"
                      command="delete"
                      divided
                      >删除无关联账号</el-dropdown-item
                    >
                  </el-dropdown-menu></template
                >
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
        <template #empty><ListEmpty v-if="!loading" message="暂无符合条件的员工" /></template>
      </el-table>

      <!-- Pagination -->
      <div class="org-table-footer">
        <el-pagination
          background
          :current-page="page"
          :page-size="size"
          layout="prev, pager, next"
          :total="total"
          @update:current-page="onPageChange"
        />
      </div>
    </div>
    <EmployeeEntryDialog
      v-model="entryVisible"
      :departments="departments"
      @saved="fetchEmployees"
    />
    <EmployeeEditor
      v-model="editorVisible"
      :employee="editingEmployee"
      :departments="departments"
      @saved="fetchEmployees"
    />

    <!-- Invite Employee Dialog -->
    <el-dialog
      v-model="inviteDialogVisible"
      :title="grantTarget ? '设为 HR' : '邀请 HR'"
      width="480px"
      destroy-on-close
      :before-close="closeDialog"
    >
      <el-form :model="inviteForm" ref="inviteFormRef" :rules="inviteRules" label-width="100px">
        <el-form-item v-if="grantTarget" label="员工">
          {{ grantTarget.realname }}（{{ grantTarget.email }}）
        </el-form-item>
        <el-form-item v-if="!grantTarget" label="邮箱" prop="email">
          <el-input v-model="inviteForm.email" placeholder="请输入员工邮箱" />
        </el-form-item>
        <el-form-item v-if="!grantTarget" label="所属部门" prop="department_id">
          <el-select v-model="inviteForm.department_id" placeholder="请选择部门" filterable>
            <el-option
              v-for="dept in departments"
              :key="dept.id"
              :label="dept.name"
              :value="dept.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item v-if="grantTarget?.needs_initial_password" label="初始密码" required>
          <el-input
            v-model="initialPassword"
            type="password"
            show-password
            autocomplete="new-password"
            maxlength="64"
            placeholder="8 至 64 个字符"
          />
        </el-form-item>
        <el-form-item label="管辖部门" prop="managed_department_ids">
          <el-select
            v-model="inviteForm.managed_department_ids"
            multiple
            filterable
            placeholder="请选择管辖部门"
          >
            <el-option
              v-for="dept in departments"
              :key="dept.id"
              :label="dept.name"
              :value="dept.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="submitting" @click="inviteDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">
          {{ grantTarget ? '确认授权' : '发送邀请' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import EmployeeEntryDialog from './components/EmployeeEntryDialog.vue'
import DepartmentIcon from '@/components/organization/DepartmentIcon.vue'
import EmployeeRoleTags from '@/components/organization/EmployeeRoleTags.vue'
import PersonCell from '@/components/common/PersonCell.vue'
import ListEmpty from '@/components/common/ListEmpty.vue'
import OrganizationHeading from '@/components/organization/OrganizationHeading.vue'
import { UserFilled } from '@element-plus/icons-vue'
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox, type FormInstance } from 'element-plus'
import { Plus, Search, EditPen } from '@element-plus/icons-vue'
import {
  activateEmployee,
  getUserList,
  inviteUser,
  getAllDepartments,
  grantHR,
} from '@/apis/user/api'
import { useUserStore } from '@/stores/user/store'
import { apiErrorMessage } from '@/apis/common/request'
import { confirmAction } from '@/utils/common/confirmAction'
import { type User, type Department } from '@/stores/user/store'
import { deleteEmployee, updateEmployeeStatus } from '@/apis/employee/api'
import EmployeeEditor from './components/EmployeeEditor.vue'
import RevokeHrButton from '@/components/organization/RevokeHrButton.vue'

/* State */
const entryVisible = ref(false)
const searchText = ref('')
const keyword = ref('')
const initialPassword = ref('')
function applySearch() {
  keyword.value = searchText.value.trim()
  onDepartmentChange()
}
const loading = ref(false)
const page = ref(1)
const size = ref(10)
const total = ref(0)
const employeeList = ref<User[]>([])
const departments = ref<Department[]>([])
const selectedDepartmentId = ref<string | null>(null)
const editorVisible = ref(false)
const editingEmployee = ref<User | null>(null)
const actionId = ref('')

async function openActivation(employee: User) {
  const result = await ElMessageBox.prompt(
    `为「${employee.realname}」设置初始登录密码`,
    '开通员工账号',
    {
      inputType: 'password',
      inputValidator: (value: string) =>
        Boolean(value?.trim() && value.length >= 8 && value.length <= 64) ||
        '请输入 8 至 64 个字符的密码',
      confirmButtonText: '开通',
      cancelButtonText: '取消',
    },
  ).catch(() => null)
  if (!result || typeof result !== 'object') return
  try {
    await activateEmployee(employee.id, result.value)
    ElMessage.success('员工账号已开通')
    await fetchEmployees()
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '开通账号失败'))
  }
}

function openEditor(employee: User) {
  editingEmployee.value = employee
  editorVisible.value = true
}

async function handleAction(employee: User, command: string) {
  if (actionId.value) return
  const labels: Record<string, string> = {
    ACTIVE: '恢复正常',
    BLOCKED: '禁用账号',
    RESIGNED: '标记离职',
    delete: '删除账号',
  }
  const label = labels[command]
  if (!label) return
  const confirmed = await ElMessageBox.confirm(
    command === 'delete'
      ? `确定删除“${employee.realname}”吗？有关联记录的账号会保留。`
      : `确定将“${employee.realname}”${label}吗？招聘历史将保留。`,
    label,
    { type: 'warning', confirmButtonText: '确认', cancelButtonText: '取消' },
  )
    .then(() => true)
    .catch(() => false)
  if (!confirmed) return
  actionId.value = employee.id
  try {
    if (command === 'delete') {
      await deleteEmployee(employee.id)
      if (employeeList.value.length === 1 && page.value > 1) page.value -= 1
    } else await updateEmployeeStatus(employee.id, command as User['status'])
    ElMessage.success(`已${label}`)
    await fetchEmployees()
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, `${label}失败`))
  } finally {
    actionId.value = ''
  }
}

/* Current user info */
const userStore = useUserStore()
const route = useRoute()

/* Invite Dialog */
const inviteDialogVisible = ref(false)
const grantTarget = ref<User | null>(null)
const submitting = ref(false)
const newForm = () => ({
  email: '',
  department_id: '',
  is_hr: true,
  managed_department_ids: [] as string[],
})
const inviteForm = ref(newForm())
const inviteFormRef = ref<FormInstance>()
const inviteRules = {
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email' as const, message: '请输入有效邮箱', trigger: 'blur' },
  ],
  department_id: [{ required: true, message: '请选择部门', trigger: 'change' }],
  managed_department_ids: [
    { required: true, message: '请至少选择一个管辖部门', trigger: 'change' },
  ],
}

/* Fetch employee list */
const fetchEmployees = async () => {
  const requestId = ++employeeRequestId
  try {
    loading.value = true
    const params = {
      keyword: keyword.value,
      department_id: selectedDepartmentId.value || undefined,
      page: page.value,
      size: size.value,
    }
    const response = await getUserList(params)
    if (requestId !== employeeRequestId) return
    employeeList.value = response.users || []
    total.value = response.total || 0
  } catch (error) {
    if (requestId === employeeRequestId) ElMessage.error(apiErrorMessage(error, '获取员工列表失败'))
  } finally {
    if (requestId === employeeRequestId) loading.value = false
  }
}
let employeeRequestId = 0

/* Fetch departments */
const fetchDepartments = async () => {
  try {
    const response = await getAllDepartments(true)
    departments.value = response.departments || []
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '获取部门列表失败'))
  }
}

onMounted(() => {
  if (typeof route.query.department_id === 'string')
    selectedDepartmentId.value = route.query.department_id
  fetchEmployees()
  fetchDepartments()
  if (userStore.isSuperUser && route.query.invite === 'hr') openInviteDialog()
})

/* Pagination change */
const onPageChange = (newPage: number) => {
  page.value = newPage
  fetchEmployees()
}

/* Department filter change */
const onDepartmentChange = () => {
  page.value = 1 // 重置到第一页
  fetchEmployees()
}

/* Invite functions */
const openInviteDialog = () => {
  grantTarget.value = null
  inviteForm.value = newForm()
  inviteDialogVisible.value = true
}

const openGrantDialog = (employee: User) => {
  initialPassword.value = ''
  grantTarget.value = employee
  inviteForm.value = newForm()
  inviteDialogVisible.value = true
}

const closeDialog = (done: () => void) => {
  if (!submitting.value) done()
}

const submitForm = async () => {
  if (submitting.value || !inviteFormRef.value) return
  submitting.value = true
  try {
    const valid = await inviteFormRef.value.validate().catch(() => false)
    if (!valid) return
    const target = grantTarget.value
    const form = {
      ...inviteForm.value,
      managed_department_ids: [...inviteForm.value.managed_department_ids],
    }
    const scope =
      departments.value
        .filter((dept) => form.managed_department_ids.includes(dept.id))
        .map((dept) => dept.name)
        .join('、') || '暂无'
    if (target) {
      if (
        target.needs_initial_password &&
        (!initialPassword.value.trim() || initialPassword.value.length < 8)
      ) {
        ElMessage.warning('请设置至少 8 个字符的初始密码')
        return
      }
      if (
        !(await confirmAction(
          '授予 HR 权限',
          `将「${target.realname}」（${target.email}）设为 HR，管辖部门：${scope}。`,
          '确认授权',
        ))
      )
        return
      await grantHR(
        target.id,
        form.managed_department_ids,
        target.needs_initial_password ? initialPassword.value : undefined,
      )
      initialPassword.value = ''
      ElMessage.success('已设为 HR')
      inviteDialogVisible.value = false
      await fetchEmployees()
    } else {
      const department = departments.value.find((dept) => dept.id === form.department_id)?.name
      const role = `HR（管辖部门：${scope}）`
      if (
        !(await confirmAction(
          '发送注册邀请',
          `向 ${form.email} 发送邀请，注册后将加入${department || '所选部门'}，角色为${role}。`,
          '确认发送',
        ))
      )
        return
      await inviteUser(form)
      ElMessage.success('邀请已发送')
      inviteDialogVisible.value = false
    }
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, grantTarget.value ? '授权失败' : '邀请失败'))
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.employee-search {
  flex-wrap: wrap;
}
.employee-search .el-input {
  flex: 1 1 220px;
  max-width: 340px;
}
.employee-search .el-select {
  width: min(180px, 100%);
}
.employee-search .form-hint {
  margin-left: auto;
}
</style>
