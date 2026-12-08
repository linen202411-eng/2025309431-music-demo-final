'use strict'

const crypto = require('crypto')
const { fail } = require('./errors')

const DEFAULT_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000
const SCRYPT_KEY_LENGTH = 64
const TOKEN_BYTES = 32
const USERNAME_PATTERN = /^[A-Za-z0-9_-]{4,20}$/
const TOKEN_PATTERN = /^[a-f0-9]{64}$/i

function normalizeUsername(value) {
  return String(value || '').trim()
}

function validateCredentials(username, password) {
  const normalizedUsername = normalizeUsername(username)
  const normalizedPassword = String(password || '')

  if (!USERNAME_PATTERN.test(normalizedUsername)) {
    fail('VALIDATION_ERROR', '账号需为4-20位字母、数字、下划线或短横线')
  }
  if (normalizedPassword.length < 6 || normalizedPassword.length > 32) {
    fail('VALIDATION_ERROR', '密码长度需为6-32位')
  }

  return {
    username: normalizedUsername,
    password: normalizedPassword
  }
}

function createPasswordRecord(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, SCRYPT_KEY_LENGTH).toString('hex')
  return {
    passwordSalt: salt,
    passwordHash: hash
  }
}

function verifyPassword(password, salt, expectedHash) {
  if (!salt || !expectedHash) {
    return false
  }

  let actual
  let expected
  try {
    actual = crypto.scryptSync(String(password), String(salt), SCRYPT_KEY_LENGTH)
    expected = Buffer.from(String(expectedHash), 'hex')
  } catch (error) {
    return false
  }

  if (expected.length !== actual.length) {
    return false
  }
  return crypto.timingSafeEqual(actual, expected)
}

function createSessionToken() {
  return crypto.randomBytes(TOKEN_BYTES).toString('hex')
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex')
}

function publicUser(user) {
  return {
    _id: user._id,
    username: user.username
  }
}

function createAuthService(options) {
  const settings = options || {}
  const repository = settings.repository
  const clock = settings.clock || Date.now
  const sessionTtlMs = settings.sessionTtlMs || DEFAULT_SESSION_TTL_MS

  if (!repository) {
    throw new Error('createAuthService requires repository')
  }

  async function issueSession(user) {
    const token = createSessionToken()
    const now = new Date(clock())
    const expiresAt = new Date(now.getTime() + sessionTtlMs)

    await repository.createSession({
      tokenHash: hashToken(token),
      userId: user._id,
      createdAt: now,
      expiresAt
    })

    return {
      token,
      user: publicUser(user)
    }
  }

  async function register(input) {
    const values = validateCredentials(input && input.username, input && input.password)
    const existing = await repository.findUserByUsername(values.username)
    if (existing) {
      fail('USERNAME_EXISTS', '该账号已被使用，请更换练习账号')
    }

    const now = new Date(clock())
    const passwordRecord = createPasswordRecord(values.password)
    const user = await repository.createUser({
      username: values.username,
      passwordHash: passwordRecord.passwordHash,
      passwordSalt: passwordRecord.passwordSalt,
      createdAt: now,
      updatedAt: now
    })

    return issueSession(user)
  }

  async function login(input) {
    const values = validateCredentials(input && input.username, input && input.password)
    const user = await repository.findUserByUsername(values.username)
    const valid = user && verifyPassword(
      values.password,
      user.passwordSalt,
      user.passwordHash
    )

    if (!valid) {
      fail('INVALID_CREDENTIALS', '账号或密码错误，请重新输入')
    }
    return issueSession(user)
  }

  async function authenticate(token) {
    const value = String(token || '')
    if (!TOKEN_PATTERN.test(value)) {
      fail('UNAUTHORIZED', '请先登录后再进行个人操作')
    }

    const tokenHash = hashToken(value)
    const session = await repository.findSessionByTokenHash(tokenHash)
    if (!session) {
      fail('UNAUTHORIZED', '登录状态已失效，请重新登录')
    }

    const nowMs = clock()
    if (new Date(session.expiresAt).getTime() <= nowMs) {
      await repository.deleteSessionByTokenHash(tokenHash)
      fail('UNAUTHORIZED', '登录已过期，请重新登录')
    }

    const user = await repository.findUserById(session.userId)
    if (!user) {
      await repository.deleteSessionByTokenHash(tokenHash)
      fail('UNAUTHORIZED', '账号不存在，请重新登录')
    }

    return publicUser(user)
  }

  async function logout(token) {
    const value = String(token || '')
    if (TOKEN_PATTERN.test(value)) {
      await repository.deleteSessionByTokenHash(hashToken(value))
    }
    return { loggedOut: true }
  }

  return {
    register,
    login,
    authenticate,
    logout,
    hashToken
  }
}

module.exports = {
  createAuthService,
  validateCredentials,
  createPasswordRecord,
  verifyPassword,
  hashToken
}
