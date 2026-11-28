import axios, { type AxiosRequestConfig } from 'axios'
import { useUserStore } from '@/stores/user/store'

/** 将接口错误和字段校验错误整理为页面可展示的文字。 */
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return error instanceof Error ? error.message : fallback
  const detail = error.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    const messages = detail.map((entry) => entry?.msg).filter((msg) => typeof msg === 'string')
    if (messages.length) return messages.join('，')
  }
  return error.response ? `${fallback}（HTTP ${error.response.status}）` : fallback
}

const client = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL, timeout: 300000 })

client.interceptors.request.use((config) => {
  const token = useUserStore().accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/** 共用同一个客户端；下载失败时也读取后端返回的 JSON 错误。 */
async function send<T>(config: AxiosRequestConfig): Promise<T> {
  try {
    const response = await client.request<T>(config)
    return response.data
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const response = error.response
      const body = response?.data
      if (response && body instanceof Blob && body.type.includes('json') && body.size <= 65536) {
        try {
          response.data = JSON.parse(await body.text())
        } catch {
          // 非 JSON 错误响应仍保留 HTTP 状态供页面处理。
        }
      }
    }
    throw error
  }
}

export default {
  get<T = unknown>(url: string, params?: object, config?: AxiosRequestConfig): Promise<T> {
    return send({ ...config, url, method: 'GET', params })
  },
  post<T = unknown>(url: string, data?: object, config?: AxiosRequestConfig): Promise<T> {
    return send({ ...config, url, method: 'POST', data })
  },
  put<T = unknown>(url: string, data?: object, config?: AxiosRequestConfig): Promise<T> {
    return send({ ...config, url, method: 'PUT', data })
  },
  delete<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
    return send({ ...config, url, method: 'DELETE' })
  },
  patch<T = unknown>(url: string, data?: object, config?: AxiosRequestConfig): Promise<T> {
    return send({ ...config, url, method: 'PATCH', data })
  },
}
