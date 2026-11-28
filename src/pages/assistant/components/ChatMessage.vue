<script setup lang="ts">
import BrandMark from '@/components/common/BrandMark.vue'
import { formatBeijingTime as formatDate } from '@/utils/common/date'
import type { AssistantMessage } from '@/apis/assistant/api'
import AssistantReply from './AssistantReply.vue'

defineProps<{ message: AssistantMessage }>()
</script>

<template>
  <article class="message" :class="message.role">
    <div class="message-meta">
      <BrandMark v-if="message.role === 'assistant'" class="reply-mark" />
      <strong>{{ message.role === 'user' ? '你' : '招聘助手' }}</strong>
      <time :datetime="message.created_at">{{ formatDate(message.created_at) }}</time>
    </div>
    <slot name="progress" />
    <AssistantReply
      v-if="message.role === 'assistant' && message.content"
      :content="message.content"
    />
    <div v-else-if="message.role === 'user'" class="message-content">{{ message.content }}</div>
    <section v-if="message.candidates?.length" class="candidate-results" aria-label="相关候选人">
      <div class="candidate-results-heading">
        <span>相关候选人 · {{ message.candidates.length }}</span>
        <router-link :to="{ name: 'candidates' }" class="candidate-link"
          >查看候选人列表 →</router-link
        >
      </div>
      <div class="candidate-grid">
        <div v-for="candidate in message.candidates" :key="candidate.id" class="candidate-card">
          <div class="candidate-details">
            <strong>{{ candidate.name }}</strong>
            <span>{{ candidate.position_title }}</span>
          </div>
          <el-tag size="small" effect="plain">{{ candidate.status }}</el-tag>
        </div>
      </div>
    </section>
  </article>
</template>

<style scoped>
.message {
  max-width: 760px;
  margin: 0 auto 30px;
}
.message-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  font-size: 12px;
}
.message-meta time {
  font-size: 11px;
  color: var(--workspace-muted);
  font-variant-numeric: tabular-nums;
}
.message-content {
  font-size: 14px;
  line-height: 1.8;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.message.user {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.message.user .message-meta {
  margin-bottom: 8px;
}
.message.user .message-content {
  max-width: 90%;
  background: var(--workspace-ink);
  color: var(--workspace-surface);
  padding: 10px 16px;
  border-radius: 16px 4px 16px 16px;
}
.message.assistant .message-meta strong {
  color: var(--workspace-accent);
}
.candidate-results {
  margin-top: 20px;
  padding-top: 14px;
  border-top: 1px solid var(--workspace-subtle);
}
.candidate-results-heading {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
  color: var(--assistant-muted);
  font-size: 12px;
}
.candidate-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: 8px;
}
.candidate-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 13px;
  border: 1px solid var(--assistant-line);
  border-radius: 6px;
  min-width: 0;
  font-size: 13px;
}
.candidate-details {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.candidate-details strong {
  font-weight: 600;
}
.candidate-details > span {
  color: var(--assistant-muted);
  font-size: 12px;
}
.candidate-card .el-tag {
  flex-shrink: 0;
}
.candidate-link {
  color: var(--assistant-accent);
}
.candidate-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.message-meta .reply-mark {
  width: 26px;
  height: 26px;
  border-radius: 8px;
}
</style>
