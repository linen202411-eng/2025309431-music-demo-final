'use strict'

const { BackendError } = require('./errors')
const { createAuthService } = require('./auth')
const { createMusicService } = require('./music')

function success(data) {
  return {
    code: 0,
    data
  }
}

function failure(error) {
  return {
    code: error.code,
    message: error.message
  }
}

function createService(options) {
  const settings = options || {}
  const repository = settings.repository
  const clock = settings.clock || Date.now

  if (!repository) {
    throw new Error('createService requires repository')
  }

  const authService = createAuthService({
    repository,
    clock,
    sessionTtlMs: settings.sessionTtlMs
  })
  const musicService = createMusicService({
    repository,
    authService,
    clock,
    playlistLimit: settings.playlistLimit
  })

  async function handle(event) {
    const request = event && typeof event === 'object' ? event : {}
    const action = String(request.action || '').trim()

    try {
      switch (action) {
        case 'register':
          return success(await authService.register(request))
        case 'login':
          return success(await authService.login(request))
        case 'logout':
          return success(await authService.logout(request.token))
        case 'me':
          return success(await authService.authenticate(request.token))
        case 'favorite/add':
          return success(await musicService.favoriteAdd(request.token, request))
        case 'favorite/remove':
          return success(await musicService.favoriteRemove(request.token, request))
        case 'favorite/list':
          return success(await musicService.favoriteList(request.token))
        case 'history/add':
          return success(await musicService.historyAdd(request.token, request))
        case 'history/list':
          return success(await musicService.historyList(request.token))
        case 'history/clear':
          return success(await musicService.historyClear(request.token))
        case 'playlist/create':
          return success(await musicService.playlistCreate(request.token, request))
        case 'playlist/list':
          return success(await musicService.playlistList(request.token))
        case 'playlist/detail':
          return success(await musicService.playlistDetail(request.token, request))
        case 'playlist/update':
          return success(await musicService.playlistUpdate(request.token, request))
        case 'playlist/delete':
          return success(await musicService.playlistDelete(request.token, request))
        default:
          return {
            code: 'BAD_REQUEST',
            message: '不支持的操作'
          }
      }
    } catch (error) {
      if (error instanceof BackendError) {
        return failure(error)
      }
      console.error('[music_service] internal error', error && error.message)
      return {
        code: 'INTERNAL_ERROR',
        message: '服务暂时不可用，请稍后重试'
      }
    }
  }

  return {
    handle,
    authService,
    musicService
  }
}

module.exports = {
  createService
}
