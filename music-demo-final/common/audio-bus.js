import { findTrackById } from './data.js'
import store from './store.js'

export default {
  state: {
    currentTrackId: '',
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    playbackMode: 'sequence',
    audioError: '',
    seekPreviewTime: null,
    isSeeking: false
  },
  audioContext: null,
  token: 0,
  listeners: [],
  seekTimer: null,

  subscribe(listener) {
    if (typeof listener === 'function' && this.listeners.indexOf(listener) === -1) {
      this.listeners.push(listener)
      listener(this.getState())
    }
    return () => {
      const index = this.listeners.indexOf(listener)
      if (index > -1) {
        this.listeners.splice(index, 1)
      }
    }
  },
  getState() {
    return this.state
  },
  emit(event) {
    this.listeners.forEach(listener => {
      try {
        listener(this.state, event)
      } catch (error) {
        console.warn('[audio-bus] listener error', error)
      }
    })
  },
  get currentTrack() {
    return findTrackById(this.state.currentTrackId)
  },

  init() {
    if (!this.audioContext) {
      this.createContext()
    }
  },
  setTrack(id, options = {}) {
    const track = findTrackById(id)
    if (!track) {
      return
    }
    const shouldContinue = options.autoPlay !== undefined
      ? options.autoPlay
      : this.state.isPlaying
    this.state.currentTrackId = id
    this.state.currentTime = 0
    this.state.duration = track.duration || 0
    this.state.audioError = ''
    this.createContext()
    // 历史写入不阻断播放；登录后异步同步到云端，失败时保留本地镜像。
    store.pushHistory(id)
    this.emit('track-changed')
    if (shouldContinue) {
      this.play()
    }
  },
  createContext() {
    this.destroyContext()
    const track = this.currentTrack
    if (!track) {
      return
    }
    const token = ++this.token
    const context = uni.createInnerAudioContext()
    const eventId = track.id + ':' + token

    this.audioContext = context
    context.autoplay = false
    context.loop = this.state.playbackMode === 'one'
    context.src = track.audio

    context.onCanplay(() => {
      if (!this.isCurrent(context, token, eventId)) return
      if (Number.isFinite(context.duration) && context.duration > 0) {
        this.state.duration = context.duration
        this.emit('loaded')
      }
      this.state.audioError = ''
    })
    context.onPlay(() => {
      if (!this.isCurrent(context, token, eventId)) return
      this.state.isPlaying = true
      this.state.audioError = ''
      this.emit('play')
    })
    context.onPause(() => {
      if (!this.isCurrent(context, token, eventId)) return
      this.state.isPlaying = false
      this.emit('pause')
    })
    context.onStop(() => {
      if (!this.isCurrent(context, token, eventId)) return
      this.state.isPlaying = false
      this.state.currentTime = 0
      this.emit('stop')
    })
    context.onTimeUpdate(() => {
      if (!this.isCurrent(context, token, eventId)) return
      if (this.state.isSeeking) return
      this.state.currentTime = Math.max(0, context.currentTime || 0)
      if (Number.isFinite(context.duration) && context.duration > 0) {
        this.state.duration = context.duration
      }
      this.emit('time-update')
    })
    context.onSeeking(() => {
      if (!this.isCurrent(context, token, eventId)) return
      this.state.isSeeking = true
      this.emit('seeking')
    })
    context.onSeeked(() => {
      if (!this.isCurrent(context, token, eventId)) return
      this.finishSeek(context.currentTime)
    })
    context.onEnded(() => {
      if (!this.isCurrent(context, token, eventId)) return
      this.handleEnded()
    })
    context.onError(error => {
      if (!this.isCurrent(context, token, eventId)) return
      this.state.isPlaying = false
      this.state.audioError = this.describeError(error)
      this.emit('error')
    })
  },
  isCurrent(context, token, eventId) {
    return context === this.audioContext &&
      token === this.token &&
      eventId === this.state.currentTrackId + ':' + this.token
  },
  destroyContext() {
    this.clearSeekTimer()
    const oldContext = this.audioContext
    this.audioContext = null
    this.token += 1
    if (oldContext) {
      try { oldContext.stop() } catch (error) {}
      try { oldContext.destroy() } catch (error) {}
    }
  },
  play() {
    if (!this.currentTrack) {
      return
    }
    if (!this.audioContext) {
      this.createContext()
    }
    this.audioContext.play()
  },
  pause(source) {
    if (this.audioContext) {
      this.audioContext.pause()
    }
    this.state.isPlaying = false
    this.emit('pause')
    if (source === 'app-background') {
      console.info('[audio-bus] 应用进入后台，暂停播放')
    }
  },
  stop() {
    if (this.audioContext) {
      this.audioContext.stop()
    }
    this.state.isPlaying = false
    this.state.currentTime = 0
    this.emit('stop')
  },
  togglePlay() {
    if (this.state.audioError) {
      this.retry()
      return
    }
    if (this.state.isPlaying) {
      this.pause('user-toggle')
    } else {
      this.play()
    }
  },
  changeTrack(delta) {
    if (!this.currentTrack) {
      return
    }
    const ids = ['t-small-steps', 't-night-flight', 't-slow-walk']
    const index = ids.indexOf(this.state.currentTrackId)
    const nextIndex = (index + delta + ids.length) % ids.length
    this.setTrack(ids[nextIndex])
  },
  handleEnded() {
    this.state.isPlaying = false
    this.state.currentTime = this.state.duration
    if (this.state.playbackMode === 'one') {
      this.state.currentTime = 0
      this.play()
      return
    }
    this.changeTrack(1)
  },
  setPlaybackMode(mode) {
    this.state.playbackMode = mode
    if (this.audioContext) {
      this.audioContext.loop = mode === 'one'
    }
    this.emit('mode-changed')
  },
  togglePlaybackMode() {
    this.setPlaybackMode(this.state.playbackMode === 'sequence' ? 'one' : 'sequence')
  },
  retry() {
    const resumeAfterRetry = this.state.isPlaying
    this.state.audioError = ''
    this.state.currentTime = 0
    this.createContext()
    if (resumeAfterRetry) {
      this.play()
    } else {
      this.play()
    }
  },

  // slider 拖动：先更新预览值，不立即调用seek。
  onSliderChanging(value) {
    this.state.isSeeking = true
    this.state.seekPreviewTime = value
    this.emit('seek-preview')
  },
  // slider 松手：提交seek；onSeeked事件确认前先更新提交值。
  onSliderChange(value) {
    this.state.currentTime = value
    this.state.seekPreviewTime = null
    this.emit('seek-submitted')
    if (this.audioContext && Number.isFinite(value)) {
      try {
        this.audioContext.seek(value)
        // 个别平台偶发不触发seeked时，用短定时器解除拖动锁定，避免进度条卡住。
        this.clearSeekTimer()
        this.seekTimer = setTimeout(() => {
          if (this.state.isSeeking) {
            this.finishSeek(this.audioContext ? this.audioContext.currentTime : value)
          }
        }, 1200)
      } catch (error) {
        this.state.audioError = '进度跳转失败，请重新拖动'
        this.state.isSeeking = false
        this.emit('error')
      }
    }
  },
  finishSeek(time) {
    this.clearSeekTimer()
    this.state.isSeeking = false
    this.state.seekPreviewTime = null
    this.state.currentTime = Number.isFinite(time) ? time : this.state.currentTime
    this.emit('seeked')
  },
  clearSeekTimer() {
    if (this.seekTimer) {
      clearTimeout(this.seekTimer)
      this.seekTimer = null
    }
  },
  formatTime(seconds) {
    const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0
    const minutes = Math.floor(safe / 60)
    const rest = safe % 60
    return String(minutes).padStart(2, '0') + ':' + String(rest).padStart(2, '0')
  },
  describeError(error) {
    const code = error && error.errCode ? error.errCode : 'UNKNOWN'
    const message = error && error.errMsg ? error.errMsg : '音频资源无法播放'
    return message + '（错误码：' + code + '）'
  },
  destroy() {
    this.destroyContext()
    this.listeners = []
  }
}
