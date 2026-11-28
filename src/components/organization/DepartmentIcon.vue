<script setup lang="ts">
import { computed } from 'vue'
import {
  Briefcase,
  DataAnalysis,
  Headset,
  Monitor,
  OfficeBuilding,
  Operation,
  Stamp,
  User,
  Wallet,
} from '@element-plus/icons-vue'

const props = defineProps<{ name: string; label?: boolean }>()
const departments = new Map([
  ['人事部', { icon: User, tone: 'violet' }],
  ['客服部', { icon: Headset, tone: 'teal' }],
  ['市场部', { icon: DataAnalysis, tone: 'orange' }],
  ['技术部', { icon: Monitor, tone: 'blue' }],
  ['法务部', { icon: Stamp, tone: 'indigo' }],
  ['行政部', { icon: Briefcase, tone: 'rose' }],
  ['财务部', { icon: Wallet, tone: 'green' }],
  ['运营部', { icon: Operation, tone: 'amber' }],
])
const tones = [...departments.values()].map((item) => item.tone)
const style = computed(() => {
  const known = departments.get(props.name)
  if (known) return known
  const hash = Array.from(props.name).reduce(
    (value, char) => (value * 31 + char.charCodeAt(0)) >>> 0,
    0,
  )
  return { icon: OfficeBuilding, tone: tones[hash % tones.length] }
})
</script>

<template>
  <span
    class="department-icon"
    :class="{ chip: label }"
    :data-icon-tone="style.tone"
    :aria-hidden="label ? undefined : true"
  >
    <el-icon><component :is="style.icon" /></el-icon>
    <span v-if="label">{{ name }}</span>
  </span>
</template>

<style scoped>
.department-icon {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--icon-bg);
  color: var(--icon-fg);
  font-size: 18px;
}
.department-icon.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  width: auto;
  height: auto;
  max-width: 100%;
  padding: 3px 9px;
  border-radius: 7px;
  font-size: 13px;
  font-weight: 600;
  line-height: 22px;
}
.chip span {
  overflow-wrap: anywhere;
}
</style>
