<template>
  <view class="page" :style="{ paddingTop: navTop + 'px' }">
    <view class="nav">
      <view class="back" @tap="goBack"><text>‹</text></view>
      <text class="nav-title">正在播放</text>
      <view class="mode" @tap="toggleMode"><text>{{ playbackModeText }}</text></view>
    </view>

    <view class="record-stage">
      <view class="record" :class="{ playing: isPlaying }">
        <image class="cover" :src="currentTrack.cover" mode="aspectFill"></image>
      </view>
    </view>

    <view class="track-info">
      <view class="title-row">
        <text class="title">{{ currentTrack.title }}</text>
        <image
          class="favorite"
          src="/static/player/like.png"
          mode="aspectFit"
          :class="{ liked: isFavorite }"
          @tap="toggleFavorite"
        ></image>
      </view>
      <text class="artist">{{ currentTrack.artist }}</text>
    </view>

    <view class="slider-area">
      <slider
        class="progress-slider"
        :value="displayTime"
        :min="0"
        :max="Math.ceil(duration)"
        :step="1"
        :block-size="20"
        activeColor="#ffbd79"
        backgroundColor="rgba(255,255,255,.16)"
        @changing="onChanging"
        @change="onChange"
      />
      <view class="time-row">
        <text>{{ formatTime(displayTime) }}</text>
        <text>{{ formatTime(duration) }}</text>
      </view>
    </view>

    <view class="controls">
      <view class="side" @tap="changeTrack(-1)"><text>上一首</text></view>
      <view class="play" @tap="togglePlay"><text>{{ isPlaying ? '暂停' : '播放' }}</text></view>
      <view class="side" @tap="changeTrack(1)"><text>下一首</text></view>
    </view>

    <view v-if="audioError" class="error-card">
      <view class="error-copy">
        <text class="error-title">音频播放失败</text>
        <text class="error-message">{{ audioError }}</text>
      </view>
      <view class="retry" @tap="retry"><text>重试</text></view>
    </view>

    <view class="mode-note">
      <text>拖动进度时先显示预览，松手后提交seek，seeked确认。</text>
    </view>
  </view>
</template>

<script>
import store from '../../common/store.js'
import { getCustomNavTop } from '../../common/ui.js'

export default {
  data() {
    return {
      currentTrack: null,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      displayTime: 0,
      audioError: '',
      playbackMode: 'sequence',
      isFavorite: false,
      favoriteBusy: false,
      navTop: 12
    }
  },
  computed: {
    playbackModeText() {
      return this.playbackMode === 'sequence' ? '顺序' : '单曲'
    }
  },
  onLoad() {
    this.navTop = getCustomNavTop()
    this.sync()
    this.unsubscribe = this.$audio.subscribe(() => this.sync())
    this.unsubscribeStore = store.subscribe(() => this.syncFavorite())
    if (!this.currentTrack) {
      this.$audio.setTrack('t-small-steps', { autoPlay: false })
    }
  },
  onUnload() {
    if (this.unsubscribe) {
      this.unsubscribe()
    }
    if (this.unsubscribeStore) {
      this.unsubscribeStore()
    }
  },
  methods: {
    sync() {
      const state = this.$audio.state
      this.currentTrack = this.$audio.currentTrack
      this.isPlaying = state.isPlaying
      this.duration = state.duration
      this.currentTime = state.currentTime
      this.displayTime = state.isSeeking && state.seekPreviewTime !== null ? state.seekPreviewTime : state.currentTime
      this.audioError = state.audioError
      this.playbackMode = state.playbackMode
      this.syncFavorite()
    },
    syncFavorite() {
      const id = this.currentTrack ? this.currentTrack.id : this.$audio.state.currentTrackId
      this.isFavorite = store.isFavorite(id)
    },
    goBack() {
      uni.navigateBack({
        fail: () => uni.reLaunch({ url: '/pages/discover/discover' })
      })
    },
    togglePlay() {
      this.$audio.togglePlay()
    },
    changeTrack(delta) {
      this.$audio.changeTrack(delta)
    },
    toggleMode() {
      this.$audio.togglePlaybackMode()
    },
    toggleFavorite() {
      if (this.favoriteBusy || !this.currentTrack) return
      if (!store.isCloudMode()) {
        uni.showModal({
          title: '收藏到云端',
          content: '当前为游客模式。登录后可跨设备同步；也可以先只保存在本机。',
          confirmText: '本机收藏',
          cancelText: '去登录',
          success: result => {
            if (result.confirm) {
              this.commitFavorite()
            } else if (result.cancel) {
              uni.navigateTo({ url: '/pages/login/login?mode=login' })
            }
          }
        })
        return
      }
      this.commitFavorite()
    },
    async commitFavorite() {
      if (this.favoriteBusy || !this.currentTrack) return
      this.favoriteBusy = true
      try {
        const favorite = await store.toggleFavorite(this.currentTrack.id)
        this.isFavorite = favorite
        uni.showToast({
          title: favorite ? '已收藏' : '已取消收藏',
          icon: 'none'
        })
      } catch (error) {
        uni.showToast({ title: error.message || '收藏操作失败', icon: 'none' })
      } finally {
        this.favoriteBusy = false
      }
    },
    onChanging(event) {
      this.$audio.onSliderChanging(Number(event.detail.value))
      this.displayTime = Number(event.detail.value)
    },
    onChange(event) {
      const value = Number(event.detail.value)
      this.$audio.onSliderChange(value)
      this.displayTime = value
    },
    retry() {
      this.$audio.retry()
    },
    formatTime(seconds) {
      return this.$audio.formatTime(seconds)
    }
  }
}
</script>

<style scoped>
.page {
  position: relative;
  min-height: 100vh;
  padding: 30rpx 38rpx calc(env(safe-area-inset-bottom) + 40rpx);
  background: radial-gradient(circle at 50% 10%, rgba(255,170,121,.14), transparent 28%), linear-gradient(170deg,#181a2e,#0d1020);
}
.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.back {
  width: 68rpx;
  height: 68rpx;
  border: 1rpx solid rgba(255,255,255,.14);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.back text {
  font-size: 48rpx;
  color: #fff;
}
.nav-title {
  font-size: 24rpx;
  color: rgba(255,255,255,.82);
}
.mode {
  height: 56rpx;
  padding: 0 22rpx;
  border: 1rpx solid rgba(255,255,255,.14);
  border-radius: 999rpx;
  display: flex;
  align-items: center;
}
.mode text {
  font-size: 18rpx;
  color: rgba(255,255,255,.7);
}
.record-stage {
  display: flex;
  height: 500rpx;
  align-items: center;
  justify-content: center;
}
.record {
  width: 420rpx;
  height: 420rpx;
  border-radius: 50%;
  padding: 52rpx;
  background: radial-gradient(circle,#202538,#0b0e18);
  border: 2rpx solid rgba(255,255,255,.12);
  display: flex;
  align-items: center;
  justify-content: center;
}
.record.playing {
  animation: spin 16s linear infinite;
}
.cover {
  width: 100%;
  height: 100%;
  border-radius: 50%;
}
.track-info {
  margin-top: 18rpx;
}
.title-row {
  display: flex;
  align-items: center;
  justify-content: center;
}
.title {
  max-width: 540rpx;
  overflow: hidden;
  font-size: 46rpx;
  font-weight: 700;
  color: #fff;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.favorite {
  width: 54rpx;
  height: 54rpx;
  margin-left: 18rpx;
  opacity: .45;
}
.favorite.liked {
  opacity: 1;
}
.artist {
  display: block;
  margin-top: 10rpx;
  text-align: center;
  font-size: 20rpx;
  color: rgba(255,255,255,.45);
}
.slider-area {
  margin-top: 42rpx;
}
.progress-slider {
  width: 100%;
}
.time-row {
  display: flex;
  justify-content: space-between;
  margin-top: 4rpx;
}
.time-row text {
  font-size: 17rpx;
  color: rgba(255,255,255,.38);
}
.controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 38rpx;
}
.side {
  width: 150rpx;
  height: 92rpx;
  border: 1rpx solid rgba(255,255,255,.12);
  border-radius: 24rpx;
  background: rgba(255,255,255,.04);
  display: flex;
  align-items: center;
  justify-content: center;
}
.side text {
  font-size: 20rpx;
  color: rgba(255,255,255,.7);
}
.play {
  width: 150rpx;
  height: 150rpx;
  border-radius: 50%;
  background: linear-gradient(145deg,#ffd49b,#f08d74);
  display: flex;
  align-items: center;
  justify-content: center;
}
.play text {
  font-size: 24rpx;
  font-weight: 700;
  color: #171a2a;
}
.error-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 24rpx;
  padding: 20rpx;
  border: 1rpx solid rgba(255,147,126,.3);
  border-radius: 22rpx;
  background: rgba(132,54,55,.2);
}
.error-copy {
  min-width: 0;
  flex: 1;
}
.error-title {
  display: block;
  font-size: 20rpx;
  font-weight: 600;
  color: #ffc0ac;
}
.error-message {
  display: block;
  margin-top: 6rpx;
  overflow: hidden;
  font-size: 16rpx;
  color: rgba(255,255,255,.52);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.retry {
  margin-left: 16rpx;
  padding: 14rpx 24rpx;
  border-radius: 999rpx;
  background: #ffc184;
}
.retry text {
  font-size: 18rpx;
  color: #1b1d2a;
}
.mode-note {
  margin-top: 28rpx;
  text-align: center;
}
.mode-note text {
  font-size: 15rpx;
  color: rgba(255,255,255,.22);
}
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>
