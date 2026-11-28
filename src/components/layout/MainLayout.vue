<template>
  <div class="app-shell" :class="{ compact: collapsed }">
    <button
      v-if="menuOpen"
      class="sidebar-backdrop"
      aria-label="关闭导航"
      tabindex="-1"
      @click="closeMenu"
    />
    <aside
      ref="sidebar"
      id="workspace-nav"
      class="app-sidebar"
      :class="{ 'is-open': menuOpen }"
      aria-label="主导航"
    >
      <router-link to="/dashboard" class="app-brand" @click="closeMenu">
        <BrandMark />
        <span class="brand-name"><strong>知序平台</strong><small>招聘系统</small></span>
      </router-link>
      <nav class="sidebar-nav">
        <template v-for="group in navigation" :key="group.title">
          <p class="nav-group-label">{{ group.title }}</p>
          <router-link
            v-for="item in group.items"
            :key="item.path"
            :to="item.path"
            class="nav-link"
            :class="{ current: route.path.startsWith(item.path) }"
            :title="item.label"
            @click="closeMenu"
          >
            <el-icon :data-icon-tone="item.tone" aria-hidden="true"
              ><component :is="item.icon" /></el-icon
            ><span>{{ item.label }}</span>
          </router-link>
        </template>
      </nav>
    </aside>
    <div class="app-body" :inert="compactViewport && menuOpen">
      <header class="app-header">
        <div class="header-location">
          <el-button
            class="menu-toggle"
            aria-controls="workspace-nav"
            text
            :icon="compactViewport ? Menu : collapsed ? Expand : Fold"
            :aria-label="compactViewport ? '打开导航' : collapsed ? '展开侧栏' : '收起侧栏'"
            :aria-expanded="compactViewport ? menuOpen : !collapsed"
            @click="toggleNavigation"
          />
          <span class="workspace-label">{{ currentGroup }}</span
          ><span class="header-divider">/</span><span>{{ pageName }}</span>
        </div>
        <el-dropdown trigger="click" @command="handleAccountCommand">
          <button class="account-trigger" type="button" aria-label="账号菜单">
            <span class="account-avatar" aria-hidden="true">{{ displayName.slice(0, 1) }}</span>
            <span class="account-copy"
              ><strong>{{ displayName }}</strong
              ><small :title="roleName">{{ roleName }}</small></span
            >
            <el-icon><ArrowDown /></el-icon>
          </button>
          <template #dropdown>
            <div v-if="userStore.user" class="account-summary">
              <span class="account-avatar" aria-hidden="true">{{ displayName.slice(0, 1) }}</span>
              <div class="summary-copy">
                <strong>{{ displayName }}</strong>
                <small
                  >{{ userStore.user.department?.name || '暂未分配部门' }} · {{ roleName }}</small
                >
              </div>
            </div>
            <el-dropdown-menu>
              <el-dropdown-item command="settings" :icon="Setting">个人设置</el-dropdown-item>
              <el-dropdown-item command="logout" :icon="SwitchButton" divided
                >退出登录</el-dropdown-item
              >
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </header>
      <main class="app-content">
        <el-alert
          v-if="accountError"
          :title="accountError"
          type="warning"
          show-icon
          :closable="false"
          class="account-error"
        >
          <el-button link type="primary" @click="refreshAccount">重新同步</el-button>
        </el-alert>
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import BrandMark from '@/components/common/BrandMark.vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { employeeRoles, useUserStore } from '@/stores/user/store'
import { isAxiosError } from 'axios'
import { getCurrentUser } from '@/apis/user/api'
import {
  Grid,
  Fold,
  Expand,
  Finished,
  Postcard,
  User,
  Key,
  OfficeBuilding,
  ArrowDown,
  Setting,
  SwitchButton,
  Cpu,
  Menu,
  Connection,
} from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const menuOpen = ref(false)
const collapsed = ref(false)
const sidebar = ref<HTMLElement | null>(null)
let menuTrigger: HTMLElement | null = null
const breakpoint = window.matchMedia('(max-width: 760px)')
const compactViewport = ref(breakpoint.matches)
function syncViewport() {
  compactViewport.value = breakpoint.matches
  menuOpen.value = false
}
function toggleNavigation() {
  if (!compactViewport.value) {
    collapsed.value = !collapsed.value
    return
  }
  menuTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
  menuOpen.value = true
  requestAnimationFrame(() =>
    sidebar.value?.querySelector<HTMLElement>('.current, .app-brand')?.focus(),
  )
}
function closeMenu() {
  if (!menuOpen.value) return
  menuOpen.value = false
  requestAnimationFrame(() => menuTrigger?.focus())
}
const accountError = ref('')
const displayName = computed(
  () => userStore.user?.realname || userStore.user?.username || '我的账号',
)
const roleName = computed(() =>
  userStore.user
    ? employeeRoles(userStore.user)
        .map((role) => role.label)
        .join(' · ')
    : '',
)
const navigation = computed(() => {
  const recruitment = [
    { path: '/dashboard', label: '招聘概览', icon: Grid, tone: 'blue' },
    { path: '/todos', label: '我的待办', icon: Finished, tone: 'green' },
    { path: '/positions', label: '职位管理', icon: Postcard, tone: 'teal' },
    { path: '/candidates', label: '候选人管理', icon: User, tone: 'orange' },
  ]
  if (userStore.canManageRecruitment)
    recruitment.splice(1, 0, { path: '/assistant', label: '招聘助手', icon: Cpu, tone: 'violet' })
  return [
    { title: '招聘工作', items: recruitment },
    ...(userStore.canManageOrganization
      ? [
          {
            title: '组织管理',
            items: [
              { path: '/employees', label: '员工管理', icon: OfficeBuilding, tone: 'indigo' },
              { path: '/departments', label: '部门管理', icon: Connection, tone: 'rose' },
              ...(userStore.isSuperUser
                ? [{ path: '/managers', label: '负责人管理', icon: User, tone: 'teal' }]
                : []),
              { path: '/hr-management', label: 'HR 管理', icon: Key, tone: 'amber' },
            ],
          },
        ]
      : []),
  ]
})
const currentGroup = computed(
  () =>
    navigation.value.find((group) => group.items.some((item) => route.path.startsWith(item.path)))
      ?.title || '账号',
)
const pageName = computed(() => {
  if (route.path === '/settings') return '个人设置'
  if (route.path === '/candidates/add') return '添加候选人'
  return (
    navigation.value
      .flatMap((group) => group.items)
      .find((item) => route.path.startsWith(item.path))?.label || '工作台'
  )
})

function handleAccountCommand(command: string) {
  if (command === 'logout') {
    userStore.logout()
    void router.replace('/login')
  } else {
    void router.push('/settings')
  }
}
function handleEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') closeMenu()
}
async function refreshAccount() {
  const token = userStore.accessToken
  accountError.value = ''
  try {
    const user = await getCurrentUser()
    if (userStore.accessToken === token) userStore.setUser(user)
  } catch (error) {
    if (userStore.accessToken !== token) return
    if (isAxiosError(error) && [401, 403].includes(error.response?.status || 0)) {
      userStore.logout()
      await router.replace('/login')
    } else {
      accountError.value = '暂时无法同步账号信息，请重试。'
    }
  }
}
watch(
  () => userStore.canManageOrganization,
  (allowed) => {
    if (!allowed && userStore.isLoggedIn && route.meta.organizationOnly)
      void router.replace('/dashboard')
  },
)
onMounted(() => {
  breakpoint.addEventListener('change', syncViewport)
  window.addEventListener('keydown', handleEscape)
  // 设置页自行加载资料，组织和超管页面已在路由守卫中同步。
  if (route.path !== '/settings' && !route.meta.organizationOnly && !route.meta.superuserOnly)
    void refreshAccount()
})
onBeforeUnmount(() => {
  breakpoint.removeEventListener('change', syncViewport)
  window.removeEventListener('keydown', handleEscape)
})
</script>

<style scoped>
.app-shell {
  display: flex;
  height: 100dvh;
  background: var(--workspace-bg);
}
.app-sidebar {
  width: 228px;
  flex: none;
  display: flex;
  flex-direction: column;
  background: var(--workspace-nav);
  border-right: 1px solid var(--workspace-border);
  color: var(--workspace-nav-text);
}
.app-brand {
  height: 88px;
  padding: 0 24px;
  display: flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
}
.app-brand :deep(.brand-mark) {
  background: var(--workspace-surface);
  color: var(--workspace-ink);
}
.brand-name {
  display: flex;
  align-items: baseline;
  gap: 8px;
  white-space: nowrap;
}
.brand-name strong {
  color: white;
  font-size: 19px;
  letter-spacing: -0.04em;
}
.brand-name small {
  color: var(--workspace-nav-text);
  font-size: 11px;
}
.sidebar-nav {
  flex: 1;
  overflow: auto;
  padding: 0 16px;
}
.nav-group-label {
  margin: 28px 12px 9px;
  color: var(--workspace-nav-text);
  font-size: 11px;
  letter-spacing: 0.08em;
  font-weight: 550;
}
.nav-group-label:first-child {
  margin-top: 12px;
}
.nav-link {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 42px;
  padding: 8px 13px;
  margin: 4px 0;
  border-radius: 8px;
  color: var(--workspace-nav-text);
  text-decoration: none;
  font-size: 14px;
  transition:
    background 0.15s,
    color 0.15s;
}
.nav-link .el-icon {
  color: var(--icon-light);
  font-size: 18px;
  flex: none;
}
.nav-link:hover {
  background: #2a2a2a;
  color: white;
}
.nav-link.current,
.nav-link.router-link-active {
  color: var(--workspace-nav-active);
  background: #353535;
  box-shadow: inset 2px 0 var(--workspace-nav-active);
  font-weight: 650;
}
.app-sidebar :focus-visible {
  outline-color: var(--workspace-nav-active);
}
.app-body {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}
.app-header {
  height: 64px;
  flex: none;
  padding: 0 clamp(16px, 2.8vw, 44px);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  background: var(--workspace-surface);
  border-bottom: 1px solid var(--workspace-border);
}
.header-location,
.account-trigger {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
}
.workspace-label,
.header-divider {
  color: var(--workspace-muted);
}
.header-divider {
  opacity: 0.65;
}
.menu-toggle {
  width: 32px;
  height: 32px;
  padding: 0;
  font-size: 18px;
}
.account-trigger {
  min-width: 0;
  border: 0;
  padding: 4px 8px;
  border-radius: 8px;
  background: transparent;
  color: var(--workspace-text);
  cursor: pointer;
}
.account-trigger:hover {
  background: var(--workspace-subtle);
}
.account-avatar {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--workspace-tint);
  color: var(--workspace-accent);
  font-weight: 650;
}
.account-copy {
  text-align: left;
  line-height: 1.4;
  max-width: 220px;
}
.account-summary {
  display: flex;
  align-items: center;
  gap: 12px;
  width: min(240px, 85vw);
  padding: 16px;
  border-bottom: 1px solid var(--workspace-border);
}
.account-summary .account-avatar {
  flex: none;
  width: 38px;
  height: 38px;
  border-radius: 12px;
}
.summary-copy {
  min-width: 0;
  display: grid;
  gap: 4px;
  overflow-wrap: anywhere;
}
.summary-copy strong {
  font-size: 14px;
  color: var(--workspace-ink);
}
.summary-copy small {
  font-size: 12px;
  line-height: 1.5;
  color: var(--workspace-muted);
}
.account-copy strong,
.account-copy small {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.account-copy small {
  color: var(--workspace-muted);
  font-size: 11px;
}
.app-content {
  flex: 1;
  min-width: 0;
  overflow: auto;
  padding: clamp(20px, 2.6vw, 40px) clamp(16px, 2.8vw, 44px) 40px;
  scrollbar-gutter: stable;
}
.account-error {
  margin-bottom: var(--space-5);
}
.sidebar-backdrop {
  display: none;
}
@media (min-width: 761px) {
  .compact .app-sidebar {
    width: 72px;
  }
  .compact .app-brand {
    padding: 0;
    justify-content: center;
  }
  .compact .brand-name,
  .compact .nav-link span:not(.el-icon) {
    display: none;
  }
  .compact .nav-group-label {
    font-size: 0;
    border-top: 1px solid var(--workspace-border);
    margin: 18px 6px 10px;
  }
  .compact .sidebar-nav {
    padding: 0 10px;
  }
  .compact .nav-link {
    padding: 0;
    justify-content: center;
  }
}
@media (max-width: 760px) {
  .app-sidebar {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 2001;
    transform: translateX(-100%);
    visibility: hidden;
    transition:
      transform 0.16s,
      visibility 0.16s;
  }
  .app-sidebar.is-open {
    transform: none;
    visibility: visible;
  }
  .sidebar-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 2000;
    border: 0;
    background: var(--el-mask-color);
  }
  .app-header {
    height: 56px;
    padding: 0 12px;
  }
  .app-content {
    padding: 20px 14px 32px;
    scrollbar-gutter: auto;
  }
  .account-copy {
    display: none;
  }
  .header-location {
    gap: 8px;
  }
}
</style>
