'use strict'

const { fail } = require('./errors')
const { TRACK_IDS } = require('./catalog')

function normalizeText(value) {
  return String(value || '').trim()
}

function normalizeTrackId(value) {
  const trackId = normalizeText(value)
  if (!trackId || TRACK_IDS.indexOf(trackId) === -1) {
    fail('VALIDATION_ERROR', '歌曲不存在或已下架')
  }
  return trackId
}

function normalizeTrackIds(value) {
  if (!Array.isArray(value)) {
    fail('VALIDATION_ERROR', '请至少选择一首歌曲')
  }

  const result = []
  value.forEach(item => {
    const trackId = normalizeTrackId(item)
    if (result.indexOf(trackId) === -1) {
      result.push(trackId)
    }
  })

  if (!result.length) {
    fail('VALIDATION_ERROR', '请至少选择一首歌曲')
  }
  if (result.length > 20) {
    fail('VALIDATION_ERROR', '一个歌单最多选择20首歌曲')
  }
  return result
}

function validatePlaylist(input) {
  const title = normalizeText(input && input.title)
  const description = normalizeText(input && input.description)

  if (!title) {
    fail('VALIDATION_ERROR', '请填写歌单名称')
  }
  if (title.length > 30) {
    fail('VALIDATION_ERROR', '歌单名称最多30个字符')
  }
  if (description.length > 100) {
    fail('VALIDATION_ERROR', '歌单简介最多100个字符')
  }

  return {
    title,
    description,
    trackIds: normalizeTrackIds(input && input.trackIds)
  }
}

function normalizeRequestId(value) {
  const requestId = normalizeText(value)
  if (!requestId) {
    fail('VALIDATION_ERROR', 'requestId不能为空')
  }
  if (requestId.length > 100) {
    fail('VALIDATION_ERROR', 'requestId长度不能超过100个字符')
  }
  return requestId
}

function publicPlaylist(item) {
  return {
    _id: item._id,
    title: item.title,
    description: item.description,
    trackIds: Array.isArray(item.trackIds) ? item.trackIds.slice() : [],
    createdAt: item.createdAt,
    updatedAt: item.updatedAt || item.createdAt
  }
}

function createMusicService(options) {
  const settings = options || {}
  const repository = settings.repository
  const authService = settings.authService
  const clock = settings.clock || Date.now
  const playlistLimit = settings.playlistLimit || 50

  if (!repository || !authService) {
    throw new Error('createMusicService requires repository and authService')
  }

  async function currentUser(token) {
    return authService.authenticate(token)
  }

  async function favoriteAdd(token, payload) {
    const user = await currentUser(token)
    const trackId = normalizeTrackId(payload && payload.trackId)
    const existing = await repository.findFavorite(user._id, trackId)
    if (existing) {
      return { trackId, duplicated: true }
    }

    await repository.createFavorite({
      ownerId: user._id,
      trackId,
      createdAt: new Date(clock())
    })
    return { trackId, duplicated: false }
  }

  async function favoriteRemove(token, payload) {
    const user = await currentUser(token)
    const trackId = normalizeTrackId(payload && payload.trackId)
    const deleted = await repository.deleteFavorite(user._id, trackId)
    if (!deleted) {
      fail('NOT_FOUND', '该歌曲不在收藏列表中')
    }
    return { trackId, deleted: true }
  }

  async function favoriteList(token) {
    const user = await currentUser(token)
    const items = await repository.listFavorites(user._id, 100)
    return {
      items: items.map(item => ({
        trackId: item.trackId,
        createdAt: item.createdAt
      }))
    }
  }

  async function historyAdd(token, payload) {
    const user = await currentUser(token)
    const trackId = normalizeTrackId(payload && payload.trackId)
    const playedAt = new Date(clock())
    const item = await repository.upsertHistory({
      ownerId: user._id,
      trackId,
      playedAt,
      createdAt: playedAt
    })
    return {
      trackId,
      playedAt: item.playedAt
    }
  }

  async function historyList(token) {
    const user = await currentUser(token)
    const items = await repository.listHistory(user._id, 20)
    return {
      items: items.map(item => ({
        trackId: item.trackId,
        playedAt: item.playedAt
      }))
    }
  }

  async function historyClear(token) {
    const user = await currentUser(token)
    const deleted = await repository.clearHistory(user._id)
    return { deleted }
  }

  async function playlistCreate(token, payload) {
    const user = await currentUser(token)
    const input = payload || {}
    const requestId = normalizeRequestId(input.requestId)
    const existing = await repository.findPlaylistByRequestId(user._id, requestId)
    if (existing) {
      return {
        item: publicPlaylist(existing),
        duplicated: true
      }
    }

    const values = validatePlaylist(input)
    const now = new Date(clock())
    const item = await repository.createPlaylist({
      ownerId: user._id,
      requestId,
      ...values,
      createdAt: now,
      updatedAt: now
    })

    return {
      item: publicPlaylist(item),
      duplicated: false
    }
  }

  async function playlistList(token) {
    const user = await currentUser(token)
    const items = await repository.listPlaylists(user._id, playlistLimit)
    return {
      items: items.map(publicPlaylist),
      limit: playlistLimit
    }
  }

  async function playlistDetail(token, payload) {
    const user = await currentUser(token)
    const id = normalizeText(payload && payload.id)
    if (!id) {
      fail('VALIDATION_ERROR', '缺少歌单主键')
    }
    const item = await repository.findPlaylistById(id, user._id)
    if (!item) {
      fail('NOT_FOUND', '歌单不存在或无权访问')
    }
    return { item: publicPlaylist(item) }
  }

  async function playlistUpdate(token, payload) {
    const user = await currentUser(token)
    const input = payload || {}
    const id = normalizeText(input.id)
    if (!id) {
      fail('VALIDATION_ERROR', '缺少歌单主键')
    }

    const values = validatePlaylist(input)
    const updatedAt = new Date(clock())
    const updated = await repository.updatePlaylist(id, user._id, {
      ...values,
      updatedAt
    })
    if (!updated) {
      fail('NOT_FOUND', '歌单不存在或无权修改')
    }

    const item = await repository.findPlaylistById(id, user._id)
    if (!item) {
      fail('NOT_FOUND', '歌单不存在或无权访问')
    }
    return { item: publicPlaylist(item) }
  }

  async function playlistDelete(token, payload) {
    const user = await currentUser(token)
    const id = normalizeText(payload && payload.id)
    if (!id) {
      fail('VALIDATION_ERROR', '缺少歌单主键')
    }

    const deleted = await repository.deletePlaylist(id, user._id)
    if (!deleted) {
      fail('NOT_FOUND', '歌单不存在或无权删除')
    }
    return { id, deleted: true }
  }

  return {
    favoriteAdd,
    favoriteRemove,
    favoriteList,
    historyAdd,
    historyList,
    historyClear,
    playlistCreate,
    playlistList,
    playlistDetail,
    playlistUpdate,
    playlistDelete
  }
}

module.exports = {
  createMusicService,
  validatePlaylist,
  normalizeTrackId,
  normalizeTrackIds,
  publicPlaylist
}
