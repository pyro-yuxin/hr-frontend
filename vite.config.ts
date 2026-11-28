import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { parseEnv } from 'node:util'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

// 只读取前端自己的配置文件，仅向浏览器公开明确列出的参数。
const env = parseEnv(readFileSync(new URL('./.env', import.meta.url), 'utf8'))
if (!env.VITE_API_BASE_URL || !env.API_PROXY_TARGET) {
  throw new Error('请在前端 .env 中配置 VITE_API_BASE_URL 和 API_PROXY_TARGET')
}
const resumePreviewTimeout = Number(env.VITE_RESUME_PREVIEW_TIMEOUT_MS)
if (!Number.isFinite(resumePreviewTimeout) || resumePreviewTimeout <= 0) {
  throw new Error('请在前端 .env 中配置正数 VITE_RESUME_PREVIEW_TIMEOUT_MS')
}

export default defineConfig({
  envDir: false,
  envPrefix: [],
  define: {
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify(env.VITE_API_BASE_URL),
    'import.meta.env.VITE_RESUME_PREVIEW_TIMEOUT_MS': JSON.stringify(resumePreviewTimeout),
  },
  plugins: [vue(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: env.API_PROXY_TARGET,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api(?=\/|$)/, ''),
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
