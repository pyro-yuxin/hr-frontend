<script setup lang="ts">
import type { User } from '@/stores/user/store'
import { employeeRoles } from '@/stores/user/store'

defineProps<{ user: User }>()
</script>

<template>
  <div class="role-tags">
    <el-tag
      v-for="role in employeeRoles(user)"
      :key="role.label"
      :type="role.type"
      :class="{ 'admin-tag': role.admin }"
      >{{ role.label }}</el-tag
    >
  </div>
</template>

<style scoped>
.role-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.role-tags .el-tag {
  max-width: 100%;
  height: auto;
  min-height: 24px;
  padding-block: 2px;
  white-space: normal;
  overflow-wrap: anywhere;
  line-height: 1.4;
}
.role-tags .admin-tag {
  --el-tag-text-color: #60378d;
  --el-tag-bg-color: #f2eafa;
  --el-tag-border-color: #e3d2f3;
}
</style>
