<template>
  <view v-if="currentTrack" class="mini-player">
    <view class="track-cell" @tap="openPlayer">
      <image class="cover" :src="currentTrack.cover" mode="aspectFill"></image>
      <view class="meta">
        <text class="title">{{ currentTrack.title }}</text>
        <text class="artist">{{ isPlaying ? '正在播放' : '已暂停' }}</text>
      </view>
      <image class="icon" src="/static/player/play.png" mode="aspectFit" @tap.stop="togglePlay"></image>
      <image class="icon" src="/static/player/next.png" mode="aspectFit" @tap.stop="nextTrack"></image>
    </view>
    <view class="progress">
      <view class="progress-fill" :style="{ width: progressPercent + '%' }"></view>
    </view>
  </view>
</template>

<script>
import { findTrackById } from '../common/data.js'

export default {
  name: 'MiniPlayer',
  data() {
    return {
      currentTrack: null,
      isPlaying: false,
      currentTime: 0,
      duration: 0
    }
  },
  computed: {
    progressPercent() {
      if (!this.duration) return 0
      return Math.max(0, Math.min(100, (this.currentTime / this.duration) * 100))
    }
  },
  mounted() {
    this.sync()
    this.unsubscribe = this.$audio.subscribe(() => this.sync())
  },
  beforeDestroy() {
    if (this.unsubscribe) {
      this.unsubscribe()
    }
  },
  methods: {
    sync() {
      const state = this.$audio.state
      this.currentTrack = findTrackById(state.currentTrackId)
      this.isPlaying = state.isPlaying
      this.currentTime = state.isSeeking && state.seekPreviewTime !== null ? state.seekPreviewTime : state.currentTime
      this.duration = state.duration
    },
    togglePlay() {
      this.$audio.togglePlay()
    },
    nextTrack() {
      this.$audio.changeTrack(1)
    },
    openPlayer() {
      uni.navigateTo({ url: '/pages/player/player' })
    }
  }
}
</script>

<style scoped>
.mini-player {
  position: fixed;
  right: 24rpx;
  bottom: calc(env(safe-area-inset-bottom) + 18rpx);
  left: 24rpx;
  z-index: 20;
  overflow: hidden;
  border: 1rpx solid rgba(255, 255, 255, 0.1);
  border-radius: 24rpx;
  background: rgba(16, 20, 35, 0.94);
  box-shadow: 0 12rpx 40rpx rgba(0, 0, 0, 0.25);
}

.track-cell {
  display: flex;
  align-items: center;
  padding: 18rpx;
}

.cover {
  width: 84rpx;
  height: 84rpx;
  flex: 0 0 84rpx;
  border-radius: 18rpx;
  background: #1b2030;
}

.meta {
  min-width: 0;
  flex: 1;
  margin-left: 18rpx;
}

.title {
  display: block;
  overflow: hidden;
  font-size: 26rpx;
  font-weight: 600;
  color: #ffffff;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.artist {
  display: block;
  margin-top: 6rpx;
  font-size: 19rpx;
  color: rgba(255, 255, 255, 0.48);
}

.icon {
  width: 58rpx;
  height: 58rpx;
  margin-left: 16rpx;
  flex: 0 0 58rpx;
}

.progress {
  height: 4rpx;
  background: rgba(255, 255, 255, 0.12);
}

.progress-fill {
  height: 100%;
  background: #f0986b;
}
</style>
