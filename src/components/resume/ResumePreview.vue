<template>
  <section class="resume-preview" aria-label="简历预览" :aria-busy="loading">
    <header class="preview-toolbar">
      <strong>简历预览</strong>
      <el-button text :icon="Download" :loading="downloading" @click="downloadOriginal"
        >下载原件</el-button
      >
    </header>
    <p v-if="downloadError" class="download-error" role="alert">{{ downloadError }}</p>
    <div v-if="loading" class="preview-state" role="status">
      <el-icon class="is-loading" :size="24"><Loading /></el-icon>
      <strong>{{ isWord ? '正在生成 Word 预览…' : '正在加载简历…' }}</strong>
      <p>{{ isWord ? '首次转换需要一些时间，完成后会自动显示。' : '正在读取 PDF 内容。' }}</p>
    </div>
    <div v-else-if="error" class="preview-state" role="alert">
      <el-icon :size="26"><Document /></el-icon>
      <strong>暂时无法预览简历</strong>
      <p>{{ error }}</p>
      <el-button :icon="Refresh" @click="loadPreview">重试预览</el-button>
      <span>也可以下载原件查看。</span>
    </div>
    <embed
      v-else-if="url"
      :src="url"
      type="application/pdf"
      title="简历 PDF 预览"
      class="preview-document"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Document, Download, Loading, Refresh } from '@element-plus/icons-vue'
import { getResumeFile, getResumePreview } from '@/apis/candidate/api'
import { apiErrorMessage } from '@/apis/common/request'

const props = defineProps<{ fileName: string }>()
const isWord = computed(() => /\.docx?$/i.test(props.fileName))
const url = ref('')
const loading = ref(false)
const error = ref('')
const downloading = ref(false)
const downloadError = ref('')
let previewController: AbortController | null = null
let downloadController: AbortController | null = null
let downloadUrl = ''

async function loadPreview(): Promise<void> {
  previewController?.abort()
  if (url.value) URL.revokeObjectURL(url.value)
  url.value = ''
  error.value = ''
  loading.value = false
  if (!props.fileName) return
  const controller = new AbortController()
  previewController = controller
  loading.value = true
  try {
    // 预览与原件下载均走鉴权接口；Word 的转换由后端合并和复用。
    const file = await getResumePreview(props.fileName, controller.signal)
    if (controller.signal.aborted) return
    if (file.type.split(';')[0] !== 'application/pdf' || !file.size) {
      throw new Error('未取得有效的 PDF 预览，请重试或下载原件。')
    }
    url.value = URL.createObjectURL(file)
  } catch (cause) {
    if (!controller.signal.aborted)
      error.value = apiErrorMessage(cause, '预览加载失败或等待超时，请重试')
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}

async function downloadOriginal(): Promise<void> {
  if (downloading.value || !props.fileName) return
  const controller = new AbortController()
  downloadController = controller
  downloading.value = true
  downloadError.value = ''
  try {
    const fileName = props.fileName
    const file = await getResumeFile(fileName, controller.signal)
    if (controller.signal.aborted) return
    if (downloadUrl) URL.revokeObjectURL(downloadUrl)
    downloadUrl = URL.createObjectURL(file.slice(0, file.size, 'application/octet-stream'))
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    link.remove()
    // 保留至下一次下载或卸载，避免浏览器尚未接管下载时就释放 URL。
  } catch (cause) {
    if (!controller.signal.aborted)
      downloadError.value = apiErrorMessage(cause, '原件下载失败，请重试')
  } finally {
    if (!controller.signal.aborted) downloading.value = false
  }
}

watch(
  () => props.fileName,
  () => {
    downloadController?.abort()
    downloading.value = false
    downloadError.value = ''
    if (downloadUrl) URL.revokeObjectURL(downloadUrl)
    downloadUrl = ''
    void loadPreview()
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  previewController?.abort()
  downloadController?.abort()
  if (url.value) URL.revokeObjectURL(url.value)
  if (downloadUrl) URL.revokeObjectURL(downloadUrl)
})
</script>

<style scoped>
.resume-preview {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  background: var(--workspace-surface);
}
.preview-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 14px;
  border-bottom: 1px solid var(--workspace-border);
}
.preview-toolbar strong {
  color: var(--workspace-text);
  font-size: 14px;
  font-weight: 600;
}
.preview-document {
  flex: 1;
  width: 100%;
  min-height: 0;
}
.preview-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 32px 22px;
  color: var(--workspace-muted);
  text-align: center;
  font-size: 14px;
}
.preview-state strong {
  color: var(--workspace-text);
  font-weight: 600;
}
.preview-state p {
  max-width: 360px;
  margin: 0;
  line-height: 1.8;
  overflow-wrap: anywhere;
}
.preview-state span {
  font-size: 12px;
}
.preview-state > .el-icon {
  color: var(--workspace-accent);
}
.download-error {
  margin: 0;
  padding: 10px 14px;
  color: var(--workspace-warning);
  background: var(--workspace-warning-tint);
  font-size: 13px;
  line-height: 1.7;
}
@media (prefers-reduced-motion: reduce) {
  .is-loading {
    animation: none !important;
  }
}
</style>
