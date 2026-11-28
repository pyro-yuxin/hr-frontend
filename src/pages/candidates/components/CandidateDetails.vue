<script setup lang="ts">
import { computed } from 'vue'
import type { Candidate } from '@/apis/candidate/api'

const props = defineProps<{ candidate: Candidate }>()
const resumeFields = [
  ['education_experience', '教育经历'],
  ['work_experience', '工作经历'],
  ['project_experience', '项目经历'],
  ['skills', '专业技能'],
  ['self_evaluation', '自我评价'],
  ['other_information', '其他信息'],
] as const

const sections = computed(() =>
  resumeFields.flatMap(([key, label]) => {
    const text = props.candidate[key]?.trim()
    return text ? [{ key, label, paragraphs: text.split(/\r?\n(?:[ \t]*\r?\n)+/) }] : []
  }),
)
</script>

<template>
  <article class="profile">
    <header class="identity">
      <div>
        <h2>{{ candidate.name }}</h2>
        <p>{{ candidate.position.title }}</p>
      </div>
      <slot name="status" />
    </header>
    <dl class="facts">
      <div>
        <dt>邮箱</dt>
        <dd>{{ candidate.email }}</dd>
      </div>
      <div>
        <dt>手机</dt>
        <dd>{{ candidate.phone_number || '未填写' }}</dd>
      </div>
      <div>
        <dt>性别</dt>
        <dd>{{ candidate.gender || '未知' }}</dd>
      </div>
      <div>
        <dt>最高学历</dt>
        <dd>{{ candidate.highest_education || '未填写' }}</dd>
      </div>
      <div>
        <dt>实际面试官</dt>
        <dd>{{ candidate.interviews?.interviewer?.realname || '尚未安排' }}</dd>
      </div>
      <div v-if="candidate.creator">
        <dt>推荐人</dt>
        <dd>{{ candidate.creator.realname }}</dd>
      </div>
    </dl>
    <section v-for="section in sections" :key="section.key" class="profile-section">
      <h3>{{ section.label }}</h3>
      <div>
        <p v-for="(paragraph, index) in section.paragraphs" :key="index">{{ paragraph }}</p>
      </div>
    </section>
    <p v-if="!sections.length" class="empty-state">暂无简历经历信息</p>
    <section class="profile-section">
      <h3>面试评价</h3>
      <p>{{ candidate.interviews?.feedback || '尚未填写' }}</p>
    </section>
  </article>
</template>

<style scoped>
.profile {
  max-height: 64dvh;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-inline-end: var(--space-3);
  overflow-wrap: anywhere;
}
.identity {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-4);
}
.identity h2 {
  color: var(--workspace-ink);
  font-size: 24px;
  font-weight: 650;
}
.identity p,
.facts dt {
  color: var(--workspace-muted);
}
.facts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);
  margin-block: var(--space-5);
  padding: var(--space-4);
  background: var(--workspace-subtle);
  border-radius: var(--radius-control);
}
.facts dt {
  font-size: 12px;
}
.facts dd {
  margin: var(--space-1) 0 0;
}
.profile-section {
  display: grid;
  grid-template-columns: 6em minmax(0, 1fr);
  gap: var(--space-4);
  padding-block: var(--space-5);
  border-top: 1px solid var(--workspace-border);
}
.profile-section h3 {
  color: var(--workspace-ink);
  font-weight: 650;
}
.profile-section p {
  margin: 0;
  white-space: pre-wrap;
  line-height: 1.8;
}
.profile-section p + p {
  margin-top: var(--space-3);
}
@media (max-width: 640px) {
  .facts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .profile-section {
    grid-template-columns: 1fr;
    gap: var(--space-2);
  }
}
</style>
