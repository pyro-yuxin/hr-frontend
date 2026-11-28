<script setup lang="ts">
import BrandMark from '@/components/common/BrandMark.vue'

defineProps<{ title: string; subtitle?: string }>()
</script>

<template>
  <main class="auth-shell">
    <header class="auth-brand"><BrandMark /><strong>知序平台</strong><span>招聘系统</span></header>
    <section class="auth-card" aria-labelledby="auth-title">
      <header>
        <h1 id="auth-title">{{ title }}</h1>
        <p v-if="subtitle">{{ subtitle }}</p>
      </header>
      <slot />
    </section>
  </main>
</template>

<style scoped>
.auth-shell {
  display: grid;
  grid-template-rows: auto 1fr;
  min-height: 100dvh;
  background: var(--workspace-bg);
}
.auth-brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-4) clamp(20px, 4vw, 64px);
  background: var(--workspace-surface);
  border-bottom: 1px solid var(--workspace-border);
  color: var(--workspace-ink);
  font-size: 18px;
}
.auth-brand span {
  padding-left: var(--space-3);
  border-left: 1px solid var(--workspace-border);
  color: var(--workspace-muted);
  font-size: 13px;
}
.auth-card {
  place-self: center;
  width: min(440px, calc(100% - 32px));
  margin-block: clamp(24px, 6vh, 64px);
  padding: clamp(24px, 4vw, 40px);
  background: var(--workspace-surface);
  border: 1px solid var(--workspace-border);
  border-radius: var(--radius-panel);
  box-shadow: var(--shadow-panel);
}
.auth-card header {
  margin-bottom: var(--space-8);
}
.auth-card h1 {
  color: var(--workspace-ink);
  font-size: 30px;
  font-weight: 650;
  letter-spacing: -0.04em;
}
.auth-card header p,
.auth-card :deep(.auth-switch) {
  margin-top: var(--space-2);
  color: var(--workspace-muted);
  font-size: 13px;
}
.auth-card :deep(.el-form-item) {
  margin-bottom: var(--space-5);
}
.auth-card :deep(.el-button--primary) {
  min-height: 44px;
}
.auth-card :deep(.auth-switch) {
  margin-top: var(--space-6);
  text-align: center;
}
.auth-card :deep(.auth-switch a) {
  margin-left: var(--space-1);
  color: var(--workspace-ink);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
