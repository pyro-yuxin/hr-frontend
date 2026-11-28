<script setup lang="ts">
defineProps<{ name: string; secondary?: string }>()
</script>
<template>
  <span class="person-cell">
    <span class="person-initial" aria-hidden="true">{{ name?.trim().slice(0, 1) || '·' }}</span>
    <span class="person-label"
      ><strong :title="name">{{ name }}</strong
      ><small v-if="secondary" :title="secondary">{{ secondary }}</small></span
    >
  </span>
</template>
<style scoped>
.person-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.person-initial {
  background: var(--workspace-tint);
  color: var(--workspace-accent);
  width: 32px;
  height: 32px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  flex: none;
  font-weight: 650;
}
.person-label {
  min-width: 0;
}
.person-label strong,
.person-label small {
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.person-label strong {
  color: var(--workspace-ink);
  font-weight: 600;
}
.person-label small {
  margin-top: 2px;
  color: var(--workspace-muted);
  font-size: 12px;
}
</style>
