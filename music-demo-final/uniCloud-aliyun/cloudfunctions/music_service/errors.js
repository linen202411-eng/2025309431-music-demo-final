'use strict'

class BackendError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'BackendError'
    this.code = code
  }
}

function fail(code, message) {
  throw new BackendError(code, message)
}

module.exports = {
  BackendError,
  fail
}
