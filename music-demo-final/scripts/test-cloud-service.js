'use strict'

const assert = require('assert')
const fs = require('fs')
const path = require('path')
const { createService } = require('../uniCloud-aliyun/cloudfunctions/music_service/service')

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value))
}

function createMemoryRepository() {
  const state = {
    users: [],
    sessions: [],
    favorites: [],
    history: [],
    playlists: []
  }
  const counters = {
    user: 0,
    session: 0,
    favorite: 0,
    history: 0,
    playlist: 0
  }

  function nextId(collection) {
    counters[collection] += 1
    return collection + '-' + counters[collection]
  }

  return {
    state,

    async findUserByUsername(username) {
      return clone(state.users.find(item => item.username === username) || null)
    },

    async findUserById(id) {
      return clone(state.users.find(item => item._id === id) || null)
    },

    async createUser(data) {
      const item = { ...clone(data), _id: nextId('user') }
      state.users.push(item)
      return clone(item)
    },

    async createSession(data) {
      const item = { ...clone(data), _id: nextId('session') }
      state.sessions.push(item)
      return clone(item)
    },

    async findSessionByTokenHash(tokenHash) {
      return clone(state.sessions.find(item => item.tokenHash === tokenHash) || null)
    },

    async deleteSessionByTokenHash(tokenHash) {
      const before = state.sessions.length
      state.sessions = state.sessions.filter(item => item.tokenHash !== tokenHash)
      return before - state.sessions.length
    },

    async findFavorite(ownerId, trackId) {
      return clone(state.favorites.find(item => item.ownerId === ownerId && item.trackId === trackId) || null)
    },

    async createFavorite(data) {
      const item = { ...clone(data), _id: nextId('favorite') }
      state.favorites.push(item)
      return clone(item)
    },

    async deleteFavorite(ownerId, trackId) {
      const before = state.favorites.length
      state.favorites = state.favorites.filter(item => !(item.ownerId === ownerId && item.trackId === trackId))
      return before - state.favorites.length
    },

    async listFavorites(ownerId, limit) {
      return state.favorites
        .filter(item => item.ownerId === ownerId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, limit || 100)
        .map(clone)
    },

    async findHistory(ownerId, trackId) {
      return clone(state.history.find(item => item.ownerId === ownerId && item.trackId === trackId) || null)
    },

    async createHistory(data) {
      const item = { ...clone(data), _id: nextId('history') }
      state.history.push(item)
      return clone(item)
    },

    async updateHistory(id, ownerId, data) {
      const item = state.history.find(entry => entry._id === id && entry.ownerId === ownerId)
      if (!item) return 0
      Object.assign(item, clone(data))
      return 1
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
      return state.history
        .filter(item => item.ownerId === ownerId)
        .sort((a, b) => new Date(b.playedAt) - new Date(a.playedAt))
        .slice(0, limit || 20)
        .map(clone)
    },

    async clearHistory(ownerId) {
      const before = state.history.length
      state.history = state.history.filter(item => item.ownerId !== ownerId)
      return before - state.history.length
    },

    async findPlaylistByRequestId(ownerId, requestId) {
      return clone(state.playlists.find(item => item.ownerId === ownerId && item.requestId === requestId) || null)
    },

    async findPlaylistById(id, ownerId) {
      return clone(state.playlists.find(item => item._id === id && item.ownerId === ownerId) || null)
    },

    async createPlaylist(data) {
      const item = { ...clone(data), _id: nextId('playlist') }
      state.playlists.push(item)
      return clone(item)
    },

    async listPlaylists(ownerId, limit) {
      return state.playlists
        .filter(item => item.ownerId === ownerId)
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
        .slice(0, limit || 50)
        .map(clone)
    },

    async updatePlaylist(id, ownerId, data) {
      const item = state.playlists.find(entry => entry._id === id && entry.ownerId === ownerId)
      if (!item) return 0
      Object.assign(item, clone(data))
      return 1
    },

    async deletePlaylist(id, ownerId) {
      const before = state.playlists.length
      state.playlists = state.playlists.filter(item => !(item._id === id && item.ownerId === ownerId))
      return before - state.playlists.length
    }
  }
}

async function main() {
  let now = Date.UTC(2026, 11, 3, 8, 0, 0)
  const repository = createMemoryRepository()
  const service = createService({
    repository,
    clock: () => now,
    sessionTtlMs: 60 * 60 * 1000,
    playlistLimit: 20
  })

  const records = []
  let userAToken = ''
  let userBToken = ''
  let playlistId = ''

  async function test(id, name, category, execute) {
    try {
      const actual = await execute()
      records.push({
        id,
        name,
        category,
        expected: '符合预期',
        actual: actual || '符合预期',
        pass: true
      })
    } catch (error) {
      records.push({
        id,
        name,
        category,
        expected: '符合预期',
        actual: error && (error.message || String(error)),
        pass: false
      })
    }
  }

  function expectCode(result, code) {
    assert.strictEqual(result.code, code, '期望错误码 ' + code + '，实际为 ' + result.code)
    return result.message
  }

  await test('CF-01', '注册练习账号A', '正常', async () => {
    const result = await service.handle({
      action: 'register',
      username: 'student_a',
      password: 'demo-pass-a'
    })
    assert.strictEqual(result.code, 0)
    assert.match(result.data.token, /^[a-f0-9]{64}$/)
    userAToken = result.data.token
    return '账号A注册成功并获得会话'
  })

  await test('CF-02', '拒绝重复账号', '异常', async () => {
    const result = await service.handle({
      action: 'register',
      username: 'student_a',
      password: 'another-pass'
    })
    return expectCode(result, 'USERNAME_EXISTS')
  })

  await test('CF-03', '拒绝错误密码', '异常', async () => {
    const result = await service.handle({
      action: 'login',
      username: 'student_a',
      password: 'wrong-pass'
    })
    return expectCode(result, 'INVALID_CREDENTIALS')
  })

  await test('CF-04', '正确账号密码登录', '正常', async () => {
    const result = await service.handle({
      action: 'login',
      username: 'student_a',
      password: 'demo-pass-a'
    })
    assert.strictEqual(result.code, 0)
    userAToken = result.data.token
    return '登录成功并签发新会话'
  })

  await test('CF-05', '登录令牌识别当前用户', '正常', async () => {
    const result = await service.handle({
      action: 'me',
      token: userAToken
    })
    assert.strictEqual(result.code, 0)
    assert.strictEqual(result.data.username, 'student_a')
    return '当前用户为 student_a'
  })

  await test('CF-06', '无效令牌拒绝访问', '异常', async () => {
    const result = await service.handle({
      action: 'favorite/list',
      token: 'f'.repeat(64)
    })
    return expectCode(result, 'UNAUTHORIZED')
  })

  await test('CF-07', '新增收藏', '正常', async () => {
    const result = await service.handle({
      action: 'favorite/add',
      token: userAToken,
      trackId: 't-small-steps'
    })
    assert.strictEqual(result.code, 0)
    assert.strictEqual(result.data.duplicated, false)
    return '收藏写入成功'
  })

  await test('CF-08', '重复收藏不重复写入', '边界', async () => {
    const result = await service.handle({
      action: 'favorite/add',
      token: userAToken,
      trackId: 't-small-steps'
    })
    assert.strictEqual(result.code, 0)
    assert.strictEqual(result.data.duplicated, true)
    return '重复收藏被识别'
  })

  await test('CF-09', '查询本人收藏列表', '正常', async () => {
    const result = await service.handle({
      action: 'favorite/list',
      token: userAToken
    })
    assert.strictEqual(result.code, 0)
    assert.deepStrictEqual(result.data.items.map(item => item.trackId), ['t-small-steps'])
    return '收藏列表仅含本人1条记录'
  })

  await test('CF-10', '记录并查询播放历史', '正常', async () => {
    const addResult = await service.handle({
      action: 'history/add',
      token: userAToken,
      trackId: 't-night-flight'
    })
    assert.strictEqual(addResult.code, 0)
    const listResult = await service.handle({
      action: 'history/list',
      token: userAToken
    })
    assert.strictEqual(listResult.data.items[0].trackId, 't-night-flight')
    return '最近播放记录可写入并读取'
  })

  await test('CF-11', '创建云歌单', '正常', async () => {
    const result = await service.handle({
      action: 'playlist/create',
      token: userAToken,
      requestId: 'req-create-001',
      title: '课程练习歌单',
      description: '用于云函数逻辑测试',
      trackIds: ['t-small-steps', 't-night-flight']
    })
    assert.strictEqual(result.code, 0)
    assert.strictEqual(result.data.item.title, '课程练习歌单')
    playlistId = result.data.item._id
    return '歌单创建成功，主键为 ' + playlistId
  })

  await test('CF-12', '同一requestId防重复创建', '边界', async () => {
    const result = await service.handle({
      action: 'playlist/create',
      token: userAToken,
      requestId: 'req-create-001',
      title: '重复请求标题',
      trackIds: ['t-slow-walk']
    })
    assert.strictEqual(result.code, 0)
    assert.strictEqual(result.data.duplicated, true)
    assert.strictEqual(result.data.item._id, playlistId)
    return '重复提交返回原歌单，未新增第二条'
  })

  await test('CF-13', '拒绝空歌单标题', '异常', async () => {
    const result = await service.handle({
      action: 'playlist/create',
      token: userAToken,
      requestId: 'req-empty-title',
      title: '   ',
      trackIds: ['t-small-steps']
    })
    return expectCode(result, 'VALIDATION_ERROR')
  })

  await test('CF-14', '拒绝未选择歌曲', '异常', async () => {
    const result = await service.handle({
      action: 'playlist/create',
      token: userAToken,
      requestId: 'req-no-track',
      title: '空歌单',
      trackIds: []
    })
    return expectCode(result, 'VALIDATION_ERROR')
  })

  await test('CF-15', '拒绝白名单外歌曲', '异常', async () => {
    const result = await service.handle({
      action: 'playlist/create',
      token: userAToken,
      requestId: 'req-invalid-track',
      title: '非法歌曲',
      trackIds: ['t-does-not-exist']
    })
    return expectCode(result, 'VALIDATION_ERROR')
  })

  await test('CF-16', '修改本人云歌单', '正常', async () => {
    now += 60 * 1000
    const result = await service.handle({
      action: 'playlist/update',
      token: userAToken,
      id: playlistId,
      title: '课程练习歌单（已修改）',
      description: '修改后内容',
      trackIds: ['t-slow-walk']
    })
    assert.strictEqual(result.code, 0)
    assert.strictEqual(result.data.item.title, '课程练习歌单（已修改）')
    assert.deepStrictEqual(result.data.item.trackIds, ['t-slow-walk'])
    return '标题、简介和歌曲已更新'
  })

  await test('CF-17', '注册练习账号B并验证双账号隔离', '正常', async () => {
    const register = await service.handle({
      action: 'register',
      username: 'student_b',
      password: 'demo-pass-b'
    })
    assert.strictEqual(register.code, 0)
    userBToken = register.data.token
    const listResult = await service.handle({
      action: 'playlist/list',
      token: userBToken
    })
    assert.strictEqual(listResult.code, 0)
    assert.deepStrictEqual(listResult.data.items, [])
    return '账号B看不到账号A的歌单'
  })

  await test('CF-18', '拒绝账号B读取账号A歌单', '权限', async () => {
    const result = await service.handle({
      action: 'playlist/detail',
      token: userBToken,
      id: playlistId
    })
    return expectCode(result, 'NOT_FOUND')
  })

  await test('CF-19', '删除本人云歌单', '正常', async () => {
    now += 60 * 1000
    const result = await service.handle({
      action: 'playlist/delete',
      token: userAToken,
      id: playlistId
    })
    assert.strictEqual(result.code, 0)
    assert.strictEqual(result.data.deleted, true)
    const listResult = await service.handle({
      action: 'playlist/list',
      token: userAToken
    })
    assert.deepStrictEqual(listResult.data.items, [])
    return '歌单删除后列表为空'
  })

  await test('CF-20', '退出登录后旧令牌失效', '权限', async () => {
    const logout = await service.handle({
      action: 'logout',
      token: userAToken
    })
    assert.strictEqual(logout.code, 0)
    const result = await service.handle({
      action: 'favorite/list',
      token: userAToken
    })
    return expectCode(result, 'UNAUTHORIZED')
  })

  await test('CF-21', '拒绝不支持的操作', '异常', async () => {
    const result = await service.handle({
      action: 'unknown/action'
    })
    return expectCode(result, 'BAD_REQUEST')
  })

  const summary = {
    generatedAt: new Date().toISOString(),
    scope: '云函数业务逻辑本地内存仓储测试，不代表 uniCloud 线上服务空间联调结果',
    total: records.length,
    passed: records.filter(item => item.pass).length,
    failed: records.filter(item => !item.pass).length,
    records
  }

  const sourceOutputDir = path.resolve(__dirname, '..', '验收截图')
  const repositoryOutputDir = path.resolve(__dirname, '..', '..', 'screenshots')
  const outputDir = fs.existsSync(sourceOutputDir)
    ? sourceOutputDir
    : repositoryOutputDir
  fs.mkdirSync(outputDir, { recursive: true })
  const outputPath = path.join(outputDir, '云函数逻辑测试记录.json')
  fs.writeFileSync(outputPath, JSON.stringify(summary, null, 2), 'utf8')

  records.forEach(item => {
    console.log((item.pass ? 'PASS' : 'FAIL') + ' ' + item.id + ' ' + item.name + ' - ' + item.actual)
  })
  console.log('总计：' + summary.passed + '/' + summary.total + ' 通过，记录：' + outputPath)

  if (summary.failed) {
    process.exitCode = 1
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
