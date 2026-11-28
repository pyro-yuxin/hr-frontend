<template>
  <span class="brand-mark" aria-hidden="true"></span>
</template>

<style scoped>
.brand-mark {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 9px;
  color: var(--workspace-surface);
  background: var(--workspace-ink);
}
.brand-mark::before {
  content: '';
  width: 56%;
  height: 50%;
  background: currentColor;
  clip-path: polygon(
    0 0,
    100% 0,
    100% 19%,
    36% 78%,
    100% 78%,
    100% 100%,
    0 100%,
    0 81%,
    64% 22%,
    0 22%
  );
}
</style>
