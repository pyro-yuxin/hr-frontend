/** 姓名仅做基本格式检查，保留国际姓名中的空格、音标、中点和连接符。 */
export function candidateNameError(value: string | null | undefined): string {
  const name = value?.trim() || ''
  if (!name) return '请填写候选人姓名'
  if (
    Array.from(name).length > 50 ||
    !/^[\p{L}\p{M} .·・'’\-]+$/u.test(name) ||
    !/\p{L}/u.test(name)
  ) {
    return '请填写真实姓名，勿填写自我介绍或其他段落（最多 50 个字符）'
  }
  if (name.length > 3 && /^(面试官|您好|你好|大家好|我叫|我是|本人)/u.test(name)) {
    return '请只填写候选人姓名，勿填写自我介绍'
  }
  return ''
}

/** 前端快速检查常见格式错误；完整邮箱规范由创建接口再次校验。 */
export function candidateEmailError(value: string | null | undefined): string {
  const email = value?.trim() || ''
  if (!email) return '请填写候选人邮箱'
  if (email.length > 100 || !/^[^\s<>@]+@[^\s<>@.]+(?:\.[^\s<>@.]+)+$/u.test(email)) {
    return '请填写有效邮箱，例如 name@example.com'
  }
  return ''
}
