<template>
  <div class="assistant-reply" v-html="html" />
</template>

<script lang="ts">
import MarkdownIt from 'markdown-it'

// 只解析 Markdown：禁止原始 HTML 和图片，保留解析器默认的危险链接校验。
// 解析器不保存单条消息的状态，供该页面所有回复复用。
const markdown = new MarkdownIt({ html: false, breaks: true, linkify: false })
markdown.disable('image')
markdown.renderer.rules.link_open = (tokens, index, options, _env, renderer) => {
  const token = tokens[index]!
  token.attrSet('target', '_blank')
  token.attrSet('rel', 'noopener noreferrer')
  return renderer.renderToken(tokens, index, options)
}
// 对比表格在自己的容器中滚动，窄屏不撑开整个对话；键盘也可聚焦滚动。
markdown.renderer.rules.table_open = () =>
  '<div class="reply-table" role="region" aria-label="对比表格" tabindex="0"><table>\n'
markdown.renderer.rules.table_close = () => '</table></div>\n'

/** 将助手正文渲染为安全的 Markdown；不删减或截断原文。 */
export function renderAssistantReply(content: string): string {
  return markdown.render(content)
}
</script>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ content: string }>()
const html = computed(() => renderAssistantReply(props.content))
</script>

<style scoped>
.assistant-reply {
  min-width: 0;
  color: var(--workspace-text);
  font-size: 14px;
  line-height: 1.85;
  overflow-wrap: anywhere;
}
.assistant-reply :deep(> :first-child) {
  margin-top: 0;
}
.assistant-reply :deep(> :last-child) {
  margin-bottom: 0;
}
.assistant-reply :deep(p) {
  margin: 0 0 12px;
}
.assistant-reply :deep(h1),
.assistant-reply :deep(h2),
.assistant-reply :deep(h3),
.assistant-reply :deep(h4),
.assistant-reply :deep(h5),
.assistant-reply :deep(h6) {
  color: var(--workspace-ink);
  font-size: 15px;
  font-weight: 650;
  line-height: 1.6;
  margin: 22px 0 8px;
}
.assistant-reply :deep(h1),
.assistant-reply :deep(h2) {
  font-size: 16px;
}
.assistant-reply :deep(strong) {
  color: var(--workspace-ink);
  font-weight: 650;
}
.assistant-reply :deep(ul),
.assistant-reply :deep(ol) {
  margin: 8px 0 14px;
  padding-left: 1.6em;
}
.assistant-reply :deep(ul) {
  list-style: disc;
}
.assistant-reply :deep(ol) {
  list-style: decimal;
}
.assistant-reply :deep(li) {
  padding-left: 3px;
  margin: 5px 0;
}
.assistant-reply :deep(li::marker) {
  color: var(--workspace-muted);
}
.assistant-reply :deep(li > p) {
  margin: 6px 0;
}
.assistant-reply :deep(li > ul),
.assistant-reply :deep(li > ol) {
  margin: 4px 0;
}
.assistant-reply :deep(a) {
  color: var(--workspace-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.assistant-reply :deep(a:hover) {
  color: var(--workspace-accent);
}
.assistant-reply :deep(a:focus-visible),
.assistant-reply :deep(.reply-table:focus-visible) {
  outline: 2px solid var(--workspace-accent);
  outline-offset: 3px;
}
.assistant-reply :deep(blockquote) {
  margin: 16px 0;
  border-left: 3px solid var(--workspace-accent);
  padding: 8px 14px;
  background: var(--workspace-subtle);
  color: var(--workspace-text);
}
.assistant-reply :deep(blockquote > :last-child) {
  margin-bottom: 0;
}
.assistant-reply :deep(hr) {
  margin: 20px 0;
  border: 0;
  border-top: 1px solid var(--workspace-border);
}
.assistant-reply :deep(code) {
  padding: 2px 5px;
  background: var(--workspace-subtle);
  border-radius: 3px;
  font-family: Consolas, 'SFMono-Regular', monospace;
  font-size: 0.9em;
}
.assistant-reply :deep(pre) {
  margin: 14px 0;
  padding: 14px 16px;
  overflow-x: auto;
  border: 1px solid var(--workspace-border);
  border-radius: 6px;
  background: var(--workspace-subtle);
  line-height: 1.7;
}
.assistant-reply :deep(pre code) {
  padding: 0;
  background: none;
  font-size: 12px;
}
.assistant-reply :deep(.reply-table) {
  margin: 16px 0;
  overflow-x: auto;
  border: 1px solid var(--workspace-border);
  border-radius: 6px;
}
.assistant-reply :deep(table) {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  line-height: 1.7;
}
.assistant-reply :deep(th),
.assistant-reply :deep(td) {
  min-width: 90px;
  padding: 10px 12px;
  text-align: left;
  vertical-align: top;
  border-bottom: 1px solid var(--workspace-border);
}
.assistant-reply :deep(th) {
  background: var(--workspace-subtle);
  color: var(--workspace-text);
  font-weight: 600;
}
.assistant-reply :deep(tr:last-child td) {
  border-bottom: 0;
}
</style>
