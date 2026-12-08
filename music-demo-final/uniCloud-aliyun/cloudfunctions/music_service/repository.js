'use strict'

function firstRow(result) {
  return result && Array.isArray(result.data) && result.data.length
    ? result.data[0]
    : null
}

function insertedId(result) {
  return result && (result.id || result._id)
}

function createUniCloudRepository(db) {
  if (!db || typeof db.collection !== 'function') {
    throw new Error('createUniCloudRepository requires uniCloud database')
  }

  return {
    async findUserByUsername(username) {
      const result = await db.collection('user')
        .where({ username })
        .limit(1)
        .get()
      return firstRow(result)
    },

    async findUserById(id) {
      const result = await db.collection('user')
        .where({ _id: id })
        .limit(1)
        .get()
      return firstRow(result)
    },

    async createUser(data) {
      const result = await db.collection('user').add(data)
      return {
        ...data,
        _id: insertedId(result)
      }
    },

    async createSession(data) {
      const result = await db.collection('session').add(data)
      return {
        ...data,
        _id: insertedId(result)
      }
    },

    async findSessionByTokenHash(tokenHash) {
      const result = await db.collection('session')
        .where({ tokenHash })
        .limit(1)
        .get()
      return firstRow(result)
    },

    async deleteSessionByTokenHash(tokenHash) {
      const result = await db.collection('session')
        .where({ tokenHash })
        .remove()
      return Number(result && result.deleted) || 0
    },

    async findFavorite(ownerId, trackId) {
      const result = await db.collection('favorite')
        .where({ ownerId, trackId })
        .limit(1)
        .get()
      return firstRow(result)
    },

    async createFavorite(data) {
      const result = await db.collection('favorite').add(data)
      return {
        ...data,
        _id: insertedId(result)
      }
    },

    async deleteFavorite(ownerId, trackId) {
      const result = await db.collection('favorite')
        .where({ ownerId, trackId })
        .remove()
      return Number(result && result.deleted) || 0
    },

    async listFavorites(ownerId, limit) {
      const result = await db.collection('favorite')
        .where({ ownerId })
        .orderBy('createdAt', 'desc')
        .limit(limit || 100)
        .get()
      return result && Array.isArray(result.data) ? result.data : []
    },

    async findHistory(ownerId, trackId) {
      const result = await db.collection('play_history')
        .where({ ownerId, trackId })
        .limit(1)
        .get()
      return firstRow(result)
    },

    async createHistory(data) {
      const result = await db.collection('play_history').add(data)
      return {
        ...data,
        _id: insertedId(result)
      }
    },

    async updateHistory(id, ownerId, data) {
      const result = await db.collection('play_history')
        .where({ _id: id, ownerId })
        .update(data)
      return Number(result && result.updated) || 0
    },

    async upsertHistory(data) {
      const existing = await this.findHistory(data.ownerId, data.trackId)
      if (!existing) {
        return this.createHistory(data)
      }
      await this.updateHistory(existing._id, data.ownerId, {
        playedAt: data.playedAt
      })
      return {
        ...existing,
        playedAt: data.playedAt
      }
    },

    async listHistory(ownerId, limit) {
      const result = await db.collection('play_history')
        .where({ ownerId })
        .orderBy('playedAt', 'desc')
        .limit(limit || 20)
        .get()
      return result && Array.isArray(result.data) ? result.data : []
    },

    async clearHistory(ownerId) {
      const result = await db.collection('play_history')
        .where({ ownerId })
        .remove()
      return Number(result && result.deleted) || 0
    },

    async findPlaylistByRequestId(ownerId, requestId) {
      const result = await db.collection('playlist')
        .where({ ownerId, requestId })
        .limit(1)
        .get()
      return firstRow(result)
    },

    async findPlaylistById(id, ownerId) {
      const result = await db.collection('playlist')
        .where({ _id: id, ownerId })
        .limit(1)
        .get()
      return firstRow(result)
    },

    async createPlaylist(data) {
      const result = await db.collection('playlist').add(data)
      return {
        ...data,
        _id: insertedId(result)
      }
    },

    async listPlaylists(ownerId, limit) {
      const result = await db.collection('playlist')
        .where({ ownerId })
        .orderBy('updatedAt', 'desc')
        .limit(limit || 50)
        .get()
      return result && Array.isArray(result.data) ? result.data : []
    },

    async updatePlaylist(id, ownerId, data) {
      const result = await db.collection('playlist')
        .where({ _id: id, ownerId })
        .update(data)
      return Number(result && result.updated) || 0
    },

    async deletePlaylist(id, ownerId) {
      const result = await db.collection('playlist')
        .where({ _id: id, ownerId })
        .remove()
      return Number(result && result.deleted) || 0
    }
  }
}

module.exports = {
  createUniCloudRepository
}
