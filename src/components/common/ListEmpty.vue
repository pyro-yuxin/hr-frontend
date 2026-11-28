<script setup lang="ts">
import { FolderOpened } from '@element-plus/icons-vue'
defineProps<{ message: string }>()
</script>
<template>
  <div class="list-empty-message">
    <el-icon aria-hidden="true"><FolderOpened /></el-icon>
    <p>{{ message }}</p>
  </div>
</template>
<style scoped>
.list-empty-message {
  display: grid;
  justify-items: center;
  gap: 12px;
  margin: 16px 0;
}
.list-empty-message .el-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  font-size: 21px;
  background: var(--workspace-subtle);
  color: var(--workspace-muted);
}
.list-empty-message p {
  margin: 0;
  font-size: 13px;
}
</style>
