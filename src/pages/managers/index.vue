<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage, type FormInstance } from 'element-plus'
import { Plus, Search, Lock } from '@element-plus/icons-vue'
import OrganizationHeading from '@/components/organization/OrganizationHeading.vue'
import { Avatar } from '@element-plus/icons-vue'
import DepartmentIcon from '@/components/organization/DepartmentIcon.vue'
import PersonCell from '@/components/common/PersonCell.vue'
import ListEmpty from '@/components/common/ListEmpty.vue'
import EmployeeEntryDialog from '@/pages/employees/components/EmployeeEntryDialog.vue'
import { apiErrorMessage } from '@/apis/common/request'
import { getAllDepartments, getManagers, updateManagerAccount } from '@/apis/user/api'
import type { Department, User } from '@/stores/user/store'

const rows = ref<User[]>([])
const departments = ref<Department[]>([])
const total = ref(0)
const page = ref(1)
const search = ref('')
const keyword = ref('')
const loading = ref(false)
const error = ref('')
let requestId = 0
const creating = ref(false)
const editing = ref<User>()
const dialog = ref(false)
const saving = ref(false)
const form = ref({ email: '', password: '' })
const formRef = ref<FormInstance>()

async function load() {
  const id = ++requestId
  loading.value = true
  error.value = ''
  try {
    const result = await getManagers({ page: page.value, size: 10, keyword: keyword.value })
    if (id === requestId) {
      rows.value = result.users ?? []
      total.value = result.total
    }
  } catch (e) {
    if (id === requestId) error.value = apiErrorMessage(e, '获取负责人失败')
  } finally {
    if (id === requestId) loading.value = false
  }
}
function query() {
  keyword.value = search.value.trim()
  changePage(1)
}
function changePage(value: number) {
  page.value = value
  void load()
}
async function openCreate() {
  try {
    departments.value = (await getAllDepartments(true)).departments ?? []
    creating.value = true
  } catch (e) {
    ElMessage.error(apiErrorMessage(e, '读取部门失败'))
  }
}
function openAccount(user: User) {
  editing.value = user
  form.value = { email: user.email, password: '' }
  dialog.value = true
}
async function save() {
  if (!editing.value || saving.value || !(await formRef.value?.validate().catch(() => false)))
    return
  saving.value = true
  try {
    await updateManagerAccount(editing.value.id, form.value.email, form.value.password || undefined)
    dialog.value = false
    ElMessage.success('负责人账号已更新')
    await load()
  } catch (e) {
    ElMessage.error(apiErrorMessage(e, '更新账号失败'))
  } finally {
    saving.value = false
  }
}
onMounted(load)
</script>

<template>
  <section class="workspace-page organization-page">
    <OrganizationHeading
      title="负责人管理"
      :icon="Avatar"
      tone="teal"
      :count="total"
      unit="位负责人"
      :loading="loading"
    >
      <div class="page-actions">
        <el-button @click="$router.push({ name: 'employees' })">从员工中任命</el-button>
        <el-button type="primary" :icon="Plus" @click="openCreate">新建负责人</el-button>
      </div>
    </OrganizationHeading>
    <div class="content-panel">
      <form class="table-toolbar manager-search" @submit.prevent="query">
        <el-input
          v-model="search"
          :prefix-icon="Search"
          placeholder="姓名、用户名、邮箱或手机号"
          aria-label="搜索负责人"
          clearable
          maxlength="100"
          @clear="query"
        />
        <el-button native-type="submit" type="primary" plain>查询</el-button>
      </form>
      <el-alert v-if="error" :title="error" type="error" :closable="false" />
      <el-table v-loading="loading" :data="rows" row-key="id">
        <el-table-column label="负责人" min-width="180"
          ><template #default="{ row }"
            ><PersonCell :name="row.realname" :secondary="row.username" /></template
        ></el-table-column>
        <el-table-column label="所属部门" min-width="130"
          ><template #default="{ row }"
            ><DepartmentIcon v-if="row.department" :name="row.department.name" label /><span v-else
              >未分配</span
            ></template
          ></el-table-column
        >
        <el-table-column label="登录邮箱" prop="email" min-width="200" show-overflow-tooltip />
        <el-table-column label="账号状态" min-width="120"
          ><template #default="{ row }">
            <el-tag
              :type="row.status === 'ACTIVE' && !row.needs_initial_password ? 'success' : 'info'"
              >{{
                row.status === 'BLOCKED'
                  ? '已停用'
                  : row.status === 'RESIGNED'
                    ? '已离职'
                    : row.needs_initial_password
                      ? '待设置密码'
                      : '正常'
              }}</el-tag
            >
          </template></el-table-column
        >
        <el-table-column label="操作" width="155" fixed="right"
          ><template #default="{ row }">
            <el-button
              v-if="!row.is_superuser"
              type="primary"
              plain
              :icon="Lock"
              size="small"
              @click="openAccount(row)"
              >管理账号</el-button
            >
            <span v-else class="form-hint">超级管理员</span>
          </template></el-table-column
        >
        <template #empty
          ><ListEmpty v-if="!loading && !error" message="暂无符合条件的负责人"
        /></template>
      </el-table>
      <div class="org-table-footer">
        <el-pagination
          :current-page="page"
          :page-size="10"
          :total="total"
          layout="prev, pager, next"
          @update:current-page="changePage"
        />
      </div>
    </div>
    <EmployeeEntryDialog v-model="creating" manager :departments="departments" @saved="query" />
    <el-dialog
      v-model="dialog"
      title="管理负责人账号"
      width="min(460px, 94vw)"
      destroy-on-close
      :close-on-click-modal="false"
      :show-close="!saving"
      :close-on-press-escape="!saving"
      @closed="form.password = ''"
    >
      <el-form
        ref="formRef"
        :model="form"
        label-position="top"
        :disabled="saving"
        @submit.prevent="save"
      >
        <el-form-item label="负责人">{{ editing?.realname }}</el-form-item>
        <el-form-item
          label="登录邮箱"
          prop="email"
          :rules="[{ type: 'email', required: true, message: '请输入有效邮箱' }]"
          ><el-input v-model.trim="form.email" maxlength="100"
        /></el-form-item>
        <el-form-item
          label="新密码"
          prop="password"
          :rules="[
            {
              required: editing?.needs_initial_password,
              min: 8,
              max: 64,
              whitespace: true,
              message: '请输入 8 至 64 个字符的密码',
            },
          ]"
        >
          <el-input
            v-model="form.password"
            type="password"
            show-password
            autocomplete="new-password"
            maxlength="64"
            :placeholder="editing?.needs_initial_password ? '设置初始登录密码' : '留空保留现有密码'"
          />
        </el-form-item>
        <p v-if="form.password" class="form-hint">保存后，负责人需要使用新密码重新登录。</p>
      </el-form>
      <template #footer
        ><el-button :disabled="saving" @click="dialog = false">取消</el-button
        ><el-button type="primary" :loading="saving" @click="save">保存</el-button></template
      >
    </el-dialog>
  </section>
</template>

<style scoped>
.manager-search {
  flex-wrap: wrap;
}
.manager-search .el-input {
  max-width: 340px;
  flex: 1 1 220px;
}
.manager-search .form-hint {
  margin-left: auto;
}
</style>
