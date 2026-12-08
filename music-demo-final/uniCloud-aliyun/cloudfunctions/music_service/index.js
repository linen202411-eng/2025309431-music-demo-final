'use strict'

const { createUniCloudRepository } = require('./repository')
const { createService } = require('./service')

let cachedService = null

function getService() {
  if (cachedService) {
    return cachedService
  }

  const db = uniCloud.database()
  cachedService = createService({
    repository: createUniCloudRepository(db),
    clock: Date.now
  })
  return cachedService
}

exports.main = async function main(event) {
  try {
    return await getService().handle(event)
  } catch (error) {
    console.error('[music_service] initialization failed', error && error.message)
    return {
      code: 'ENV_ERROR',
      message: '云数据库初始化失败，请检查服务空间配置'
    }
  }
}
