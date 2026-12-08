<template>
  <view class="page">
    <view class="hero">
      <text class="kicker">MUSIC MAP</text>
      <text class="title">发现音乐</text>
      <view class="identity-row">
        <text class="identity">{{ accountLabel }}</text>
        <text class="identity-action" @tap="goMy">{{ cloudMode ? '查看我的' : '登录同步' }}</text>
      </view>
      <view class="hero-actions">
        <view class="search" @tap="goSearch"><text>搜索歌曲 / 歌手</text></view>
        <view class="map" @tap="goMap"><text>音乐地图</text></view>
      </view>
    </view>
    <view class="banners">
      <swiper :autoplay="true" :circular="true" :interval="3000" class="banner-swiper">
        <swiper-item v-for="banner in banners" :key="banner.id">
          <image class="banner-image" :src="banner.image" mode="aspectFill"></image>
        </swiper-item>
      </swiper>
    </view>
    <view class="section-head">
      <text class="section-title">推荐歌单</text>
      <text class="section-note">按业务id关联歌曲</text>
    </view>
    <view class="playlist-grid">
      <view v-for="playlist in playlists" :key="playlist.id" class="playlist-card" @tap="openPlaylist(playlist.id)">
        <image class="playlist-cover" :src="playlist.cover" mode="aspectFill"></image>
        <view class="playlist-meta">
          <text class="playlist-title">{{ playlist.title }}</text>
          <text class="playlist-count">{{ playlist.trackIds.length }}首歌曲</text>
        </view>
      </view>
    </view>
    <view class="section-head">
      <text class="section-title">最近播放</text>
      <text v-if="history.length" class="section-note" @tap="clearHistory">清空</text>
    </view>
    <view v-if="history.length" class="list">
      <view v-for="track in history" :key="track.id" class="list-item" @tap="playTrack(track.id)">
        <image class="list-cover" :src="track.cover" mode="aspectFill"></image>
        <view class="list-meta">
          <text class="list-title">{{ track.title }}</text>
          <text class="list-artist">{{ track.artist }}</text>
        </view>
        <text class="list-play">播放</text>
      </view>
    </view>
    <view v-else class="empty"><text>暂无最近播放，选择一首歌曲开始。</text></view>
    <mini-player></mini-player>
  </view>
</template>

<script>
import { tracks, playlists } from '../../common/data.js'
import store from '../../common/store.js'

export default {
  components: {
    miniPlayer: () => import('../../components/mini-player.vue')
  },
  data() {
    return {
      playlists,
      banners: [
        { id: 1, image: '/static/banners/banner1.jpg' },
        { id: 2, image: '/static/banners/banner3.jpg' },
        { id: 3, image: '/static/banners/banner6.jpg' }
      ],
      history: [],
      cloudMode: false,
      username: ''
    }
  },
  computed: {
    accountLabel() {
      return this.cloudMode
        ? '已登录：' + this.username
        : '游客模式：最近播放仅保存在本机'
    }
  },
  onShow() {
    this.sync()
    this.unsubscribe = store.subscribe(() => this.sync())
    if (store.isCloudMode()) {
      store.refreshCloud({ silent: true })
    }
  },
  onHide() {
    if (this.unsubscribe) this.unsubscribe()
  },
  methods: {
    sync() {
      const user = this.$session.getUser()
      this.cloudMode = store.isCloudMode()
      this.username = this.cloudMode && user ? user.username : ''
      this.history = store.state.historyIds
        .map(id => tracks.find(track => track.id === id))
        .filter(track => track)
    },
    playTrack(id) {
      this.$audio.setTrack(id)
    },
    openPlaylist(id) {
      uni.navigateTo({ url: '/pages/playlist/playlist?id=' + id })
    },
    goSearch() {
      uni.navigateTo({ url: '/pages/search/search' })
    },
    goMap() {
      uni.navigateTo({ url: '/pages/map/map' })
    },
    goMy() {
      uni.reLaunch({ url: '/pages/my/my' })
    },
    async clearHistory() {
      try {
        await store.clearHistory()
        uni.showToast({ title: '已清空', icon: 'none' })
      } catch (error) {
        uni.showToast({ title: error.message || '清空失败', icon: 'none' })
      }
    }
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: calc(env(safe-area-inset-top) + 30rpx) 32rpx 190rpx;
  background: linear-gradient(180deg, #17182a, #0d1020 45%, #090c16);
}
.hero {
  display: flex;
  flex-direction: column;
}
.kicker {
  font-size: 19rpx;
  font-weight: 700;
  color: #ffc684;
  letter-spacing: 4rpx;
}
.title {
  margin-top: 12rpx;
  font-size: 54rpx;
  font-weight: 700;
  color: #fff;
}
.identity-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 15rpx;
  padding: 14rpx 20rpx;
  border: 1rpx solid rgba(255,255,255,.07);
  border-radius: 17rpx;
  background: rgba(255,255,255,.03);
}
.identity {
  overflow: hidden;
  font-size: 17rpx;
  color: rgba(255,255,255,.42);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.identity-action {
  margin-left: 18rpx;
  flex: 0 0 auto;
  font-size: 18rpx;
  color: #ffc999;
}
.hero-actions {
  display: flex;
  margin-top: 30rpx;
}
.search,
.map {
  display: flex;
  height: 72rpx;
  align-items: center;
  justify-content: center;
  border: 1rpx solid rgba(255,255,255,.12);
  border-radius: 999rpx;
  background: rgba(255,255,255,.05);
}
.search {
  flex: 1;
  margin-right: 16rpx;
}
.map {
  width: 180rpx;
}
.search text,
.map text {
  font-size: 22rpx;
  color: rgba(255,255,255,.82);
}
.banner-swiper,
.banner-image {
  width: 100%;
  height: 260rpx;
  border-radius: 26rpx;
}
.banner-image {
  display: block;
}
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 38rpx 0 20rpx;
}
.section-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #fff;
}
.section-note {
  font-size: 19rpx;
  color: rgba(255,255,255,.42);
}
.playlist-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
}
.playlist-card {
  width: calc(50% - 12rpx);
  margin-bottom: 24rpx;
  overflow: hidden;
  border: 1rpx solid rgba(255,255,255,.08);
  border-radius: 22rpx;
  background: rgba(255,255,255,.04);
}
.playlist-cover {
  width: 100%;
  height: 230rpx;
  display: block;
}
.playlist-meta {
  padding: 18rpx;
}
.playlist-title {
  display: block;
  overflow: hidden;
  font-size: 25rpx;
  font-weight: 600;
  color: #fff;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.playlist-count {
  display: block;
  margin-top: 8rpx;
  font-size: 18rpx;
  color: rgba(255,255,255,.45);
}
.list,
.empty {
  border: 1rpx solid rgba(255,255,255,.08);
  border-radius: 22rpx;
  background: rgba(255,255,255,.03);
}
.list-item {
  display: flex;
  align-items: center;
  padding: 18rpx;
  border-bottom: 1rpx solid rgba(255,255,255,.05);
}
.list-item:last-child {
  border-bottom: 0;
}
.list-cover {
  width: 78rpx;
  height: 78rpx;
  flex: 0 0 78rpx;
  border-radius: 16rpx;
}
.list-meta {
  min-width: 0;
  flex: 1;
  margin-left: 18rpx;
}
.list-title {
  display: block;
  overflow: hidden;
  font-size: 24rpx;
  color: #fff;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.list-artist {
  display: block;
  margin-top: 6rpx;
  font-size: 18rpx;
  color: rgba(255,255,255,.42);
}
.list-play {
  padding: 10rpx 18rpx;
  border-radius: 999rpx;
  background: rgba(240,152,107,.16);
  color: #ffc9a0;
  font-size: 18rpx;
}
.empty {
  padding: 50rpx 30rpx;
  text-align: center;
}
.empty text {
  font-size: 21rpx;
  color: rgba(255,255,255,.42);
}
</style>
