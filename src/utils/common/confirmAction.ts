import { ElMessageBox } from 'element-plus'

/** 取消、按 Esc 或关闭弹窗均保留草稿，只有明确确认才允许提交。 */
export async function confirmAction(title: string, message: string, confirmButtonText: string) {
  try {
    await ElMessageBox.confirm(message, title, {
      type: 'warning',
      confirmButtonText,
      cancelButtonText: '取消',
      closeOnClickModal: false,
      autofocus: false,
    })
    return true
  } catch (reason) {
    if (reason === 'cancel' || reason === 'close') return false
    throw reason
  }
}
