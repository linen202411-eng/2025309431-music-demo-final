import { findTrackById } from './data.js'
import { call } from './cloud.js'
import session from './session.js'
import {
  readIdList,
  writeIdList,
  clearIdList,
  storageKeys,
  userStorageKey
} from './storage.js'

function validIds(ids) {
  return (Array.isArray(ids) ? ids : []).filter(id => findTrackById(id))
}

function replaceArray(target, source) {
  target.splice(0, target.length, ...source)
}

export default {
  state: {
    favoriteIds: [],
    historyIds: [],
    customPlaylists: [],
    mode: 'guest',
    userId: '',
    loading: false,
    cloudError: '',
    lastSyncedAt: 0
  },
  listeners: [],
  cloudRequestId: 0,

  async restore() {
    const [favoriteIds, historyIds] = await Promise.all([
      readIdList(storageKeys.favorite),
      readIdList(storageKeys.history)
    ])
    this.state.favoriteIds = validIds(favoriteIds)
    this.state.historyIds = validIds(historyIds)
    this.state.mode = 'guest'
    this.emit('cache-restored')
    return this.state
  },

  subscribe(listener) {
    if (typeof listener === 'function' && this.listeners.indexOf(listener) === -1) {
      this.listeners.push(listener)
      listener(this.state)
    }
    return () => {
      const index = this.listeners.indexOf(listener)
      if (index > -1) {
        this.listeners.splice(index, 1)
      }
    }
  },

  emit(event) {
    this.listeners.forEach(listener => {
      try {
        listener(this.state, event)
      } catch (error) {
        console.warn('[store] listener error', error)
      }
    })
  },

  isCloudMode() {
    return this.state.mode === 'cloud' && Boolean(this.state.userId)
  },

  async activateCloud(user, options = {}) {
    if (!user || !user._id) {
      return this.useGuest()
    }
    this.cloudRequestId += 1
    this.state.mode = 'cloud'
    this.state.userId = user._id
    this.state.customPlaylists = []
    this.state.cloudError = ''

    const [favoriteIds, historyIds] = await Promise.all([
      readIdList(userStorageKey(user._id, 'favorite')),
      readIdList(userStorageKey(user._id, 'history'))
    ])
    replaceArray(this.state.favoriteIds, validIds(favoriteIds))
    replaceArray(this.state.historyIds, validIds(historyIds))
    this.emit('cloud-account-changed')

    if (options.refresh !== false) {
      return this.refreshCloud()
    }
    return this.state
  },

  async useGuest(options = {}) {
    this.cloudRequestId += 1
    this.state.mode = 'guest'
    this.state.userId = ''
    this.state.customPlaylists = []
    this.state.loading = false
    this.state.cloudError = ''
    if (options.reload !== false) {
      const [favoriteIds, historyIds] = await Promise.all([
        readIdList(storageKeys.favorite),
        readIdList(storageKeys.history)
      ])
      replaceArray(this.state.favoriteIds, validIds(favoriteIds))
      replaceArray(this.state.historyIds, validIds(historyIds))
    }
    this.emit('guest-mode')
    return this.state
  },

  async refreshCloud(options = {}) {
    if (!this.isCloudMode() || !session.hasToken()) {
      return this.state
    }
    const requestId = ++this.cloudRequestId
    const token = session.getToken()
    this.state.loading = true
    if (!options.silent) {
      this.state.cloudError = ''
    }
    this.emit('cloud-loading')

    try {
      const [favorites, history, playlists] = await Promise.all([
        call('favorite/list', {}, token),
        call('history/list', {}, token),
        call('playlist/list', {}, token)
      ])
      if (requestId !== this.cloudRequestId || token !== session.getToken()) {
        return this.state
      }

      replaceArray(
        this.state.favoriteIds,
        validIds((favorites.items || []).map(item => item.trackId))
      )
      replaceArray(
        this.state.historyIds,
        validIds((history.items || []).map(item => item.trackId)).slice(0, 20)
      )
      this.state.customPlaylists = Array.isArray(playlists.items)
        ? playlists.items.slice()
        : []
      this.state.cloudError = ''
      this.state.lastSyncedAt = Date.now()
      this.persistUserCache()
      this.emit('cloud-loaded')
    } catch (error) {
      if (requestId !== this.cloudRequestId) {
        return this.state
      }
      this.state.cloudError = error && error.message
        ? error.message
        : '云端数据加载失败'
      this.emit('cloud-error')
    } finally {
      if (requestId === this.cloudRequestId) {
        this.state.loading = false
        this.emit('cloud-settled')
      }
    }
    return this.state
  },

  persistUserCache() {
    if (!this.state.userId) return
    writeIdList(
      userStorageKey(this.state.userId, 'favorite'),
      this.state.favoriteIds
    )
    writeIdList(
      userStorageKey(this.state.userId, 'history'),
      this.state.historyIds
    )
  },

  isFavorite(id) {
    return Boolean(findTrackById(id) && this.state.favoriteIds.indexOf(id) > -1)
  },

  async toggleFavorite(id) {
    if (!findTrackById(id)) {
      throw new Error('歌曲不存在或已下架')
    }
    const wasFavorite = this.isFavorite(id)

    if (!this.isCloudMode()) {
      this.applyFavorite(id, !wasFavorite)
      await writeIdList(storageKeys.favorite, this.state.favoriteIds)
      return !wasFavorite
    }

    await call(
      wasFavorite ? 'favorite/remove' : 'favorite/add',
      { trackId: id },
      session.getToken()
    )
    this.applyFavorite(id, !wasFavorite)
    this.persistUserCache()
    return !wasFavorite
  },

  applyFavorite(id, favorite) {
    const index = this.state.favoriteIds.indexOf(id)
    if (favorite && index === -1) {
      this.state.favoriteIds.unshift(id)
    } else if (!favorite && index > -1) {
      this.state.favoriteIds.splice(index, 1)
    }
    this.emit('favorite-changed')
  },

  pushHistory(id) {
    if (!findTrackById(id)) {
      return Promise.resolve({ synced: false })
    }
    const index = this.state.historyIds.indexOf(id)
    if (index > -1) {
      this.state.historyIds.splice(index, 1)
    }
    this.state.historyIds.unshift(id)
    if (this.state.historyIds.length > 20) {
      this.state.historyIds.length = 20
    }

    if (!this.isCloudMode()) {
      return writeIdList(storageKeys.history, this.state.historyIds).then(() => {
        this.emit('history-changed')
        return { synced: false, mode: 'guest' }
      })
    }

    this.persistUserCache()
    this.emit('history-changed')
    return call('history/add', { trackId: id }, session.getToken())
      .then(() => ({ synced: true }))
      .catch(error => {
        this.state.cloudError = error.message || '播放历史同步失败'
        this.emit('history-sync-error')
        return { synced: false, error }
      })
  },

  async clearHistory() {
    if (this.isCloudMode()) {
      await call('history/clear', {}, session.getToken())
    }
    replaceArray(this.state.historyIds, [])
    if (this.isCloudMode()) {
      this.persistUserCache()
    } else {
      await clearIdList(storageKeys.history)
    }
    this.emit('history-changed')
  },

  async getPlaylistDetail(id) {
    if (!this.isCloudMode()) {
      const cached = this.state.customPlaylists.find(item => item._id === id)
      if (cached) return cached
      throw new Error('请先登录后查看云歌单')
    }
    const data = await call('playlist/detail', { id }, session.getToken())
    this.replacePlaylist(data.item)
    return data.item
  },

  async createPlaylist(input) {
    const data = await call('playlist/create', input, session.getToken())
    this.replacePlaylist(data.item)
    this.emit('playlist-changed')
    return data.item
  },

  async updatePlaylist(input) {
    const data = await call('playlist/update', input, session.getToken())
    this.replacePlaylist(data.item)
    this.emit('playlist-changed')
    return data.item
  },

  async deletePlaylist(id) {
    await call('playlist/delete', { id }, session.getToken())
    const index = this.state.customPlaylists.findIndex(item => item._id === id)
    if (index > -1) {
      this.state.customPlaylists.splice(index, 1)
    }
    this.emit('playlist-changed')
  },

  replacePlaylist(item) {
    if (!item || !item._id) return
    const index = this.state.customPlaylists.findIndex(entry => entry._id === item._id)
    if (index > -1) {
      this.state.customPlaylists.splice(index, 1, item)
    } else {
      this.state.customPlaylists.unshift(item)
    }
  }
}
