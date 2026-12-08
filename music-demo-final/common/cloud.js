export class CloudError extends Error {
  constructor(message, code) {
    super(message)
    this.name = 'CloudError'
    this.code = code || 'UNKNOWN'
  }
}

export async function call(action, payload = {}, token = '') {
  let response
  try {
    response = await uniCloud.callFunction({
      name: 'music_service',
      data: {
        action,
        token,
        ...payload
      }
    })
  } catch (error) {
    console.error('[cloud] callFunction failed', {
      action,
      message: error && error.errMsg
    })
    throw new CloudError('网络异常，请检查网络后重试', 'NETWORK')
  }

  const result = response && response.result
  if (!result || result.code !== 0) {
    throw new CloudError(
      result && result.message ? result.message : '云函数返回异常',
      result && result.code
    )
  }
  return result.data
}

export function createRequestId(prefix = 'req') {
  const random = Math.random().toString(36).slice(2, 10)
  return prefix + '-' + Date.now().toString(36) + '-' + random
}
