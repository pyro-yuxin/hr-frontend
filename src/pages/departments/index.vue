<template>
  <section class="workspace-page organization-page departments-page">
    <OrganizationHeading
      title="部门管理"
      :icon="Connection"
      tone="rose"
      :count="total"
      unit="个部门"
      :loading="loading"
    >
      <div v-if="store.isSuperUser" class="page-actions">
        <el-button type="primary" :icon="Plus" @click="openEditor()">新建部门</el-button>
      </div>
    </OrganizationHeading>

    <div v-loading="loading" class="org-directory">
      <article
        v-for="department in departments"
        :key="department.id"
        class="org-card department-card"
      >
        <div class="org-card-body">
          <div class="org-card-heading">
            <DepartmentIcon :name="department.name" />
            <h2>{{ department.name }}</h2>
          </div>
          <p class="org-card-description">{{ department.description || '暂未填写部门说明' }}</p>
        </div>
        <footer class="org-card-footer">
          <router-link
            class="org-card-link"
            :to="{ name: 'employees', query: { department_id: department.id } }"
          >
            <el-icon><User /></el-icon>查看成员<el-icon><ArrowRight /></el-icon>
          </router-link>
          <el-dropdown v-if="store.canAssignDepartmentHeads" trigger="click">
            <el-button text :icon="MoreFilled" :aria-label="`管理${department.name}`" />
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  @click="
                    $router.push({ name: 'employees', query: { department_id: department.id } })
                  "
                  >管理负责人</el-dropdown-item
                >
                <el-dropdown-item
                  v-if="store.isSuperUser"
                  :icon="EditPen"
                  @click="openEditor(department)"
                  >编辑部门</el-dropdown-item
                >
                <el-dropdown-item
                  v-if="store.isSuperUser"
                  :icon="Delete"
                  :disabled="Boolean(deletingId)"
                  divided
                  @click="handleDelete(department)"
                  >删除部门</el-dropdown-item
                >
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </footer>
      </article>
      <ListEmpty v-if="!loading && !departments.length" class="org-empty" message="暂无部门" />
    </div>
    <div class="department-footer">
      <span class="form-hint">有关联员工、职位或 HR 管辖配置的部门无法删除。</span>
      <el-pagination
        v-model:current-page="page"
        :page-size="pageSize"
        :total="total"
        layout="prev, pager, next"
        @current-change="loadDepartments"
      />
    </div>

    <el-dialog
      v-model="editorVisible"
      :title="editingId ? '编辑部门' : '新建部门'"
      width="min(520px, calc(100vw - 32px))"
      :close-on-click-modal="false"
      :close-on-press-escape="!saving"
      :show-close="!saving"
      :before-close="beforeClose"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        @submit.prevent="saveDepartment"
      >
        <el-form-item label="部门名称" prop="name"
          ><el-input
            v-model="form.name"
            maxlength="100"
            show-word-limit
            placeholder="例如：技术部"
            :disabled="saving"
        /></el-form-item>
        <el-form-item label="部门说明" prop="description"
          ><el-input
            v-model="form.description"
            type="textarea"
            :rows="4"
            maxlength="255"
            show-word-limit
            placeholder="简要说明部门职责（选填）"
            :disabled="saving"
        /></el-form-item>
      </el-form>
      <template #footer
        ><el-button :disabled="saving" @click="editorVisible = false">取消</el-button
        ><el-button type="primary" :loading="saving" @click="saveDepartment"
          >保存部门</el-button
        ></template
      >
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import ListEmpty from '@/components/common/ListEmpty.vue'
import OrganizationHeading from '@/components/organization/OrganizationHeading.vue'
import { Connection } from '@element-plus/icons-vue'
import { nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, User, ArrowRight, MoreFilled, EditPen, Delete } from '@element-plus/icons-vue'
import DepartmentIcon from '@/components/organization/DepartmentIcon.vue'
import { useUserStore } from '@/stores/user/store'
import {
  createDepartment,
  deleteDepartment,
  getDepartmentPage,
  updateDepartment,
  type DepartmentRecord,
} from '@/apis/department/api'
import { apiErrorMessage } from '@/apis/common/request'
const store = useUserStore()

const departments = ref<DepartmentRecord[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = 10
const loading = ref(false)
const editorVisible = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const deletingId = ref<string | null>(null)
const formRef = ref<FormInstance>()
const form = reactive({ name: '', description: '' })
const rules: FormRules = {
  name: [{ required: true, whitespace: true, message: '请输入部门名称', trigger: 'blur' }],
}
let requestId = 0

async function loadDepartments() {
  const currentRequest = ++requestId
  loading.value = true
  try {
    const result = await getDepartmentPage(page.value, pageSize)
    if (currentRequest !== requestId) return
    departments.value = result.departments
    total.value = result.total
  } catch (error) {
    if (currentRequest === requestId) ElMessage.error(apiErrorMessage(error, '获取部门失败'))
  } finally {
    if (currentRequest === requestId) loading.value = false
  }
}

async function openEditor(department?: DepartmentRecord) {
  editingId.value = department?.id ?? null
  form.name = department?.name ?? ''
  form.description = department?.description ?? ''
  editorVisible.value = true
  await nextTick()
  formRef.value?.clearValidate()
}

function beforeClose(done: () => void) {
  if (!saving.value) done()
}

async function saveDepartment() {
  if (saving.value || !(await formRef.value?.validate().catch(() => false))) return
  saving.value = true
  try {
    const data = { name: form.name.trim(), description: form.description.trim() || null }
    if (editingId.value) await updateDepartment(editingId.value, data)
    else await createDepartment(data)
    ElMessage.success(editingId.value ? '部门已更新' : '部门已创建')
    editorVisible.value = false
    await loadDepartments()
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '保存部门失败'))
  } finally {
    saving.value = false
  }
}

async function handleDelete(department: DepartmentRecord) {
  if (deletingId.value) return
  try {
    await ElMessageBox.confirm(
      `确定删除“${department.name}”吗？存在关联数据时系统会阻止删除。`,
      '删除部门',
      { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' },
    )
  } catch {
    return
  }
  deletingId.value = department.id
  try {
    await deleteDepartment(department.id)
    ElMessage.success('部门已删除')
    if (departments.value.length === 1 && page.value > 1) page.value -= 1
    await loadDepartments()
  } catch (error) {
    ElMessage.error(apiErrorMessage(error, '删除部门失败'))
  } finally {
    deletingId.value = null
  }
}

onMounted(loadDepartments)
</script>

<style scoped>
.department-card {
  min-height: 200px;
}
.department-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  padding: 22px 0;
}
.department-footer .form-hint {
  max-width: 70%;
}
@media (max-width: 700px) {
  .department-footer .form-hint {
    max-width: 100%;
  }
}
</style>
