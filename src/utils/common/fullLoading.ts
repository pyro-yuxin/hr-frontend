import { ElLoading } from 'element-plus'

// 模块内共用一个遮罩；调用方在任务结束或取消时关闭。
let loading: ReturnType<typeof ElLoading.service> | null = null

function hide() {
  loading?.close()
  loading = null
}

function show(text = '加载中...') {
  hide()
  loading = ElLoading.service({
    fullscreen: true,
    lock: true,
    text,
    background: 'rgba(0, 0, 0, 0.7)',
  })
}

export default { show, hide }
