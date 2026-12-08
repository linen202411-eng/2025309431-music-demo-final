const KEYS = {
  favorite: 'music-demo-final-guest-favorite-ids',
  history: 'music-demo-final-guest-history-ids',
  userFavoritePrefix: 'music-demo-final-user-favorite-ids-',
  userHistoryPrefix: 'music-demo-final-user-history-ids-'
}

export function readIdList(key) {
  return new Promise(resolve => {
    uni.getStorage({
      key,
      success: result => {
        const value = result.data
        if (Array.isArray(value) && value.every(item => typeof item === 'string')) {
          resolve(value)
        } else {
          resolve([])
        }
      },
      fail: () => resolve([])
    })
  })
}

export function writeIdList(key, ids) {
  return new Promise(resolve => {
    uni.setStorage({
      key,
      data: Array.isArray(ids) ? ids : [],
      success: () => resolve(true),
      fail: () => resolve(false)
    })
  })
}

export function clearIdList(key) {
  return new Promise(resolve => {
    uni.removeStorage({
      key,
      success: () => resolve(true),
      fail: () => resolve(false)
    })
  })
}

export function userStorageKey(userId, type) {
  if (!userId || (type !== 'favorite' && type !== 'history')) {
    return ''
  }
  return type === 'favorite'
    ? KEYS.userFavoritePrefix + userId
    : KEYS.userHistoryPrefix + userId
}

export const storageKeys = KEYS
