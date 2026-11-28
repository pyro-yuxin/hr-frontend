const beijingFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

/** 按北京时间展示接口日期，格式异常时保留原文供排查。 */
export function formatBeijingTime(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : beijingFormatter.format(date)
}
