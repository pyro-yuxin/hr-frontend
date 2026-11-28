<template>
  <section class="workspace-page">
    <WorkspaceHeading title="我的待办">
      <el-button :icon="Refresh" :loading="loading" @click="load">刷新</el-button>
    </WorkspaceHeading>

    <div class="content-panel">
      <nav class="todo-tabs" aria-label="待办分类">
        <router-link
          v-for="tab in tabs"
          :key="tab.kind"
          :to="{ name: 'todos', query: { tab: tab.kind } }"
          :class="{ selected: kind === tab.kind }"
          :aria-current="kind === tab.kind ? 'page' : undefined"
        >
          {{ tab.label }}
        </router-link>
      </nav>
      <el-alert v-if="error" type="error" :title="error" show-icon :closable="false" />
      <el-table v-else v-loading="loading" :data="items" row-key="id">
        <el-table-column
          :label="kind === 'positions' ? '招聘职位' : '候选人 / 职位'"
          min-width="195"
        >
          <template #default="{ row }">
            <strong>{{ row.title }}</strong>
            <div v-if="kind !== 'positions'" class="form-hint">{{ row.position }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="department" label="部门" min-width="115" show-overflow-tooltip />
        <el-table-column label="待办事项" min-width="150">
          <template #default="{ row }"
            ><el-tag :type="row.task === '即将面试' ? 'primary' : 'warning'">{{
              row.task
            }}</el-tag></template
          >
        </el-table-column>
        <el-table-column
          :label="kind === 'interviews' ? '面试时间（北京时间）' : '更新时间（北京时间）'"
          min-width="180"
        >
          <template #default="{ row }">{{ formatBeijingTime(row.time) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <router-link class="item-link" :to="destination(row)">{{
              kind === 'positions' ? '查看职位' : '查看投递'
            }}</router-link>
          </template>
        </el-table-column>
        <template #empty><ListEmpty v-if="!loading" :message="emptyMessage" /></template>
      </el-table>
      <el-pagination
        v-if="!error && total > 0"
        class="p-4 justify-end"
        background
        layout="total, prev, pager, next"
        :current-page="page"
        :page-size="pageSize"
        :total="total"
        @update:current-page="page = $event"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Refresh } from '@element-plus/icons-vue'
import { getTodos, type TodoItem, type TodoKind } from '@/apis/dashboard/api'
import { apiErrorMessage } from '@/apis/common/request'
import ListEmpty from '@/components/common/ListEmpty.vue'
import WorkspaceHeading from '@/components/common/WorkspaceHeading.vue'
import { useUserStore } from '@/stores/user/store'
import { formatBeijingTime } from '@/utils/common/date'

const route = useRoute()
const userStore = useUserStore()
const tabs = computed<{ kind: TodoKind; label: string }[]>(() => {
  const interviews = { kind: 'interviews' as const, label: '我的面试' }
  return userStore.canManageRecruitment
    ? [
        { kind: 'candidates', label: '候选人跟进' },
        { kind: 'positions', label: '职位待发布' },
        interviews,
      ]
    : [interviews]
})
const kind = computed(
  () => tabs.value.find((tab) => tab.kind === route.query.tab)?.kind ?? tabs.value[0]!.kind,
)
const emptyMessage = computed(
  () =>
    ({
      positions: '暂无待发布的职位',
      candidates: '暂无待跟进的投递',
      interviews: '暂无待参加或待反馈的面试',
    })[kind.value],
)
const items = ref<TodoItem[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = 15
const loading = ref(false)
const error = ref('')
let request: AbortController | undefined

function destination(row: TodoItem) {
  return kind.value === 'positions'
    ? { name: 'positions', query: { position_id: row.id } }
    : { name: 'candidates', query: { candidate_id: row.id } }
}

async function load() {
  request?.abort()
  const controller = new AbortController()
  request = controller
  loading.value = true
  error.value = ''
  items.value = []
  try {
    const result = await getTodos(kind.value, page.value, pageSize, controller.signal)
    if (controller.signal.aborted) return
    total.value = result.total
    const lastPage = Math.max(1, Math.ceil(result.total / pageSize))
    if (page.value > lastPage) page.value = lastPage
    else items.value = result.items
  } catch (cause) {
    if (!controller.signal.aborted) error.value = apiErrorMessage(cause, '读取待办失败，请刷新重试')
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}
watch(
  kind,
  () => {
    page.value = 1
    total.value = 0
  },
  { flush: 'sync' },
)
watch([kind, page], load, { immediate: true })
onBeforeUnmount(() => request?.abort())
</script>

<style scoped>
.todo-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  padding: 0 var(--space-5);
  border-bottom: 1px solid var(--workspace-border);
}
.todo-tabs a {
  padding: var(--space-4) 0;
  border-bottom: 2px solid transparent;
  color: var(--workspace-muted);
  font-weight: 550;
}
.todo-tabs .selected {
  color: var(--workspace-ink);
  border-color: currentColor;
}
.item-link {
  color: var(--workspace-ink);
  font-weight: 600;
}
.item-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
