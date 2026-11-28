<script setup lang="ts">
import type { Component } from 'vue'
import '@/styles/organization/index.css'

defineProps<{
  title: string
  icon: Component
  tone: string
  count: number
  unit: string
  loading?: boolean
}>()
</script>

<template>
  <header class="org-heading">
    <div class="org-heading-title">
      <span class="org-heading-icon" :data-icon-tone="tone" aria-hidden="true">
        <el-icon><component :is="icon" /></el-icon>
      </span>
      <div>
        <h1>{{ title }}</h1>
        <p>{{ loading ? '正在读取…' : `共 ${count} ${unit}` }}</p>
      </div>
    </div>
    <div v-if="$slots.default" class="page-actions"><slot /></div>
  </header>
</template>
