import { call } from './cloud.js'

const TOKEN_KEY = 'music-demo-final-token-v1'
const USER_KEY = 'music-demo-final-user-v1'

function validUser(user) {
  return Boolean(user && user._id && user.username)
}

function persistSession(data) {
  if (!data || !data.token || !validUser(data.user)) {
    throw new Error('登录会话无效')
  }
  const user = {
    _id: data.user._id,
    username: data.user.username
  }
  uni.setStorageSync(TOKEN_KEY, data.token)
  uni.setStorageSync(USER_KEY, user)
  this.state.token = data.token
  this.state.user = user
  return user
}

export default {
  state: {
    token: '',
    user: null,
    validating: false
  },

  restore() {
    this.state.token = uni.getStorageSync(TOKEN_KEY) || ''
    const cached = uni.getStorageSync(USER_KEY)
    this.state.user = validUser(cached)
      ? { _id: cached._id, username: cached.username }
      : null
    return {
      token: this.state.token,
      user: this.state.user
    }
  },

  hasToken() {
    return Boolean(this.state.token)
  },

  getToken() {
    return this.state.token || ''
  },

  getUser() {
    return this.state.user
  },

  async login(username, password) {
    const data = await call('login', { username, password })
    return persistSession.call(this, data)
  },

  async register(username, password) {
    const data = await call('register', { username, password })
    return persistSession.call(this, data)
  },

  async validate() {
    if (!this.state.token) {
      return null
    }
    this.state.validating = true
    try {
      const user = await call('me', {}, this.state.token)
      this.state.user = { _id: user._id, username: user.username }
      uni.setStorageSync(USER_KEY, this.state.user)
      return this.state.user
    } catch (error) {
      if (error && error.code === 'UNAUTHORIZED') {
        this.clear()
      }
      throw error
    } finally {
      this.state.validating = false
    }
  },

  async logout() {
    const token = this.state.token
    try {
      if (token) {
        await call('logout', {}, token)
      }
    } finally {
      this.clear()
    }
  },

  clear() {
    this.state.token = ''
    this.state.user = null
    uni.removeStorageSync(TOKEN_KEY)
    uni.removeStorageSync(USER_KEY)
  }
}
