<template>
  <view class="page">
    <view class="hero">
      <text class="kicker">MY MUSIC</text>
      <text class="title">我的音乐</text>
      <text class="note">{{ modeNote }}</text>
    </view>

    <view class="account-card">
      <view class="account-main">
        <view class="avatar">
          <text>{{ userInitial }}</text>
        </view>
        <view class="account-copy">
          <text class="account-name">{{ username }}</text>
          <text class="account-status">{{ cloudMode ? '已登录 · 云数据按账号隔离' : '游客模式 · 数据仅保存在本机' }}</text>
        </view>
      </view>
      <view v-if="cloudMode" class="account-action logout" @tap="confirmLogout"><text>退出</text></view>
      <view v-else class="account-action" @tap="goLogin"><text>登录</text></view>
    </view>

    <view v-if="loading" class="sync-card">
      <text class="sync-title">正在同步云端数据…</text>
      <text class="sync-copy">收藏、播放历史和自建歌单会在服务器确认后更新。</text>
    </view>
    <view v-else-if="cloudError" class="error-card">
      <view class="error-copy">
        <text class="error-title">云端数据加载失败</text>
        <text class="error-message">{{ cloudError }}</text>
      </view>
      <view class="retry" @tap="retry"><text>重试</text></view>
    </view>

    <view class="section-head">
      <view>
        <text class="section-title">我的歌单</text>
        <text class="section-note">{{ customPlaylists.length }}个</text>
      </view>
      <view v-if="cloudMode" class="small-action" @tap="createPlaylist"><text>新建</text></view>
    </view>
    <view v-if="customPlaylists.length" class="playlist-list">
      <view v-for="item in customPlaylists" :key="item._id" class="playlist-item" @tap="openCloudPlaylist(item._id)">
        <image class="playlist-cover" :src="playlistCover(item)" mode="aspectFill"></image>
        <view class="playlist-meta">
          <text class="playlist-title">{{ item.title }}</text>
          <text class="playlist-desc">{{ item.trackIds.length }}首 · {{ item.description || '暂无简介' }}</text>
        </view>
        <text class="edit-link" @tap.stop="editPlaylist(item._id)">编辑</text>
      </view>
    </view>
    <view v-else class="empty">
      <text>{{ cloudMode ? '还没有自建歌单，点击“新建”创建第一张。' : '登录后可创建、修改和删除云端歌单。' }}</text>
    </view>

    <view class="section-head">
      <view>
        <text class="section-title">我喜欢的歌曲</text>
        <text class="section-note">{{ favorites.length }}首</text>
      </view>
    </view>
    <view v-if="favorites.length" class="list">
      <view v-for="track in favorites" :key="track.id" class="item" @tap="playTrack(track.id)">
        <image class="cover" :src="track.cover" mode="aspectFill"></image>
        <view class="meta">
          <text class="name">{{ track.title }}</text>
          <text class="artist">{{ track.artist }}</text>
        </view>
        <text class="like" @tap.stop="removeFavorite(track.id)">{{ busyFavoriteId === track.id ? '处理中' : '取消' }}</text>
      </view>
    </view>
    <view v-else class="empty"><text>暂无收藏，可在歌单或播放页点击心形图标。</text></view>

    <view class="section-head">
      <view>
        <text class="section-title">最近播放</text>
        <text class="section-note">{{ history.length }}首</text>
      </view>
      <text v-if="history.length" class="small-text-action" @tap="clearHistory">清空</text>
    </view>
    <view v-if="history.length" class="list">
      <view v-for="track in history" :key="track.id" class="item" @tap="playTrack(track.id)">
        <image class="cover" :src="track.cover" mode="aspectFill"></image>
        <view class="meta">
          <text class="name">{{ track.title }}</text>
          <text class="artist">{{ track.artist }}</text>
        </view>
        <text class="play">播放</text>
      </view>
    </view>
    <view v-else class="empty"><text>暂无最近播放，播放歌曲后会自动记录。</text></view>

    <view class="map-entry" @tap="goMap">
      <view>
        <text class="map-title">音乐地图</text>
        <text class="map-note">查看示例地点并打开对应歌单</text>
      </view>
      <text class="map-arrow">›</text>
    </view>
    <mini-player></mini-player>
  </view>
</template>

<script>
import { tracks } from '../../common/data.js'
import store from '../../common/store.js'

function trackById(id) {
  return tracks.find(track => track.id === id) || null
}

export default {
  components: {
    miniPlayer: () => import('../../components/mini-player.vue')
  },
  data() {
    return {
      favorites: [],
      history: [],
      customPlaylists: [],
      cloudMode: false,
      username: '游客',
      loading: false,
      cloudError: '',
      busyFavoriteId: ''
    }
  },
  computed: {
    userInitial() {
      return this.cloudMode ? this.username.slice(0, 1).toUpperCase() : '游'
    },
    modeNote() {
      return this.cloudMode
        ? '云端收藏、播放历史与自建歌单已启用'
        : '登录后可跨设备同步课程练习数据'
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
  onUnload() {
    if (this.unsubscribe) this.unsubscribe()
  },
  methods: {
    sync() {
      const user = this.$session.getUser()
      this.cloudMode = store.isCloudMode()
      this.username = this.cloudMode && user ? user.username : '游客'
      this.favorites = store.state.favoriteIds
        .map(trackById)
        .filter(Boolean)
      this.history = store.state.historyIds
        .map(trackById)
        .filter(Boolean)
      this.customPlaylists = store.state.customPlaylists.slice()
      this.loading = store.state.loading
      this.cloudError = store.state.cloudError
    },
    playlistCover(item) {
      const track = item && Array.isArray(item.trackIds)
        ? trackById(item.trackIds[0])
        : null
      return track ? track.cover : '/static/images/record.png'
    },
    playTrack(id) {
      this.$audio.setTrack(id)
    },
    async removeFavorite(id) {
      if (this.busyFavoriteId) return
      this.busyFavoriteId = id
      try {
        await store.toggleFavorite(id)
        uni.showToast({ title: '已取消收藏', icon: 'none' })
      } catch (error) {
        uni.showToast({ title: error.message || '操作失败', icon: 'none' })
      } finally {
        this.busyFavoriteId = ''
      }
    },
    async clearHistory() {
      try {
        await store.clearHistory()
        uni.showToast({ title: '已清空', icon: 'none' })
      } catch (error) {
        uni.showToast({ title: error.message || '清空失败', icon: 'none' })
      }
    },
    goLogin() {
      uni.navigateTo({ url: '/pages/login/login?mode=login' })
    },
    createPlaylist() {
      if (!this.cloudMode) {
        this.goLogin()
        return
      }
      uni.navigateTo({ url: '/pages/my-playlist/my-playlist' })
    },
    openCloudPlaylist(id) {
      uni.navigateTo({
        url: '/pages/playlist/playlist?source=cloud&id=' + id
      })
    },
    editPlaylist(id) {
      uni.navigateTo({
        url: '/pages/my-playlist/my-playlist?id=' + id
      })
    },
    retry() {
      store.refreshCloud()
    },
    confirmLogout() {
      uni.showModal({
        title: '退出登录',
        content: '退出后切换到游客本地数据，云端记录不会被删除。',
        success: result => {
          if (result.confirm) {
            this.logout()
          }
        }
      })
    },
    async logout() {
      try {
        await this.$session.logout()
      } catch (error) {
        // 本地会话在 finally 中清除；网络失败时仍允许安全退出。
      }
      await store.useGuest()
      uni.showToast({ title: '已退出登录', icon: 'none' })
      this.sync()
    },
    goMap() {
      uni.navigateTo({ url: '/pages/map/map' })
    }
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: calc(env(safe-area-inset-top) + 34rpx) 32rpx 190rpx;
  background:
    radial-gradient(circle at 90% 2%, rgba(240,152,107,.14), transparent 25%),
    linear-gradient(180deg, #17182a, #0d1020);
}
.hero {
  padding-bottom: 26rpx;
}
.kicker {
  display: block;
  font-size: 17rpx;
  font-weight: 700;
  letter-spacing: 4rpx;
  color: #ffc684;
}
.title {
  display: block;
  margin-top: 10rpx;
  font-size: 50rpx;
  font-weight: 700;
  color: #fff;
}
.note {
  display: block;
  margin-top: 10rpx;
  font-size: 19rpx;
  color: rgba(255,255,255,.42);
}
.account-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx;
  border: 1rpx solid rgba(255,255,255,.1);
  border-radius: 26rpx;
  background: rgba(255,255,255,.05);
}
.account-main {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
}
.avatar {
  display: flex;
  width: 82rpx;
  height: 82rpx;
  flex: 0 0 82rpx;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: linear-gradient(145deg,#ffd49b,#f08d74);
}
.avatar text {
  font-size: 32rpx;
  font-weight: 700;
  color: #171a2a;
}
.account-copy {
  min-width: 0;
  flex: 1;
  margin-left: 20rpx;
}
.account-name {
  display: block;
  overflow: hidden;
  font-size: 29rpx;
  font-weight: 700;
  color: #fff;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.account-status {
  display: block;
  margin-top: 7rpx;
  font-size: 17rpx;
  line-height: 1.4;
  color: rgba(255,255,255,.42);
}
.account-action {
  margin-left: 16rpx;
  padding: 14rpx 25rpx;
  border-radius: 999rpx;
  background: #ffbd79;
}
.account-action text {
  font-size: 19rpx;
  font-weight: 700;
  color: #181b2c;
}
.account-action.logout {
  border: 1rpx solid rgba(255,255,255,.12);
  background: rgba(255,255,255,.04);
}
.account-action.logout text {
  color: rgba(255,255,255,.62);
}
.sync-card,
.error-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 18rpx;
  padding: 20rpx;
  border-radius: 20rpx;
}
.sync-card {
  border: 1rpx solid rgba(255,189,121,.22);
  background: rgba(255,189,121,.07);
}
.sync-title {
  font-size: 19rpx;
  color: #ffd4a4;
}
.sync-copy {
  display: none;
}
.error-card {
  border: 1rpx solid rgba(255,147,126,.3);
  background: rgba(132,54,55,.2);
}
.error-copy {
  min-width: 0;
  flex: 1;
}
.error-title {
  display: block;
  font-size: 19rpx;
  font-weight: 600;
  color: #ffc0ac;
}
.error-message {
  display: block;
  margin-top: 6rpx;
  overflow: hidden;
  font-size: 17rpx;
  color: rgba(255,255,255,.5);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.retry {
  margin-left: 16rpx;
  padding: 12rpx 22rpx;
  border-radius: 999rpx;
  background: #ffc184;
}
.retry text {
  font-size: 18rpx;
  color: #1b1d2a;
}
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 32rpx 0 15rpx;
}
.section-title {
  font-size: 29rpx;
  font-weight: 700;
  color: #fff;
}
.section-note {
  margin-left: 10rpx;
  font-size: 17rpx;
  color: rgba(255,255,255,.36);
}
.small-action {
  padding: 10rpx 20rpx;
  border-radius: 999rpx;
  background: rgba(255,189,121,.14);
}
.small-action text,
.small-text-action {
  font-size: 18rpx;
  color: #ffc999;
}
.playlist-list,
.list {
  border: 1rpx solid rgba(255,255,255,.08);
  border-radius: 23rpx;
  background: rgba(255,255,255,.03);
  overflow: hidden;
}
.playlist-item,
.item {
  display: flex;
  align-items: center;
  padding: 18rpx;
  border-bottom: 1rpx solid rgba(255,255,255,.05);
}
.playlist-item:last-child,
.item:last-child {
  border-bottom: 0;
}
.playlist-cover,
.cover {
  width: 76rpx;
  height: 76rpx;
  flex: 0 0 76rpx;
  border-radius: 16rpx;
}
.playlist-meta,
.meta {
  min-width: 0;
  flex: 1;
  margin-left: 18rpx;
}
.playlist-title,
.name {
  display: block;
  overflow: hidden;
  font-size: 24rpx;
  color: #fff;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.playlist-desc,
.artist {
  display: block;
  margin-top: 6rpx;
  overflow: hidden;
  font-size: 18rpx;
  color: rgba(255,255,255,.4);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.edit-link {
  padding: 10rpx 17rpx;
  border-radius: 999rpx;
  background: rgba(255,255,255,.06);
  font-size: 17rpx;
  color: rgba(255,255,255,.58);
}
.like,
.play {
  padding: 10rpx 18rpx;
  border-radius: 999rpx;
  background: rgba(240,152,107,.16);
  color: #ffc9a0;
  font-size: 18rpx;
}
.empty {
  padding: 46rpx 28rpx;
  border: 1rpx solid rgba(255,255,255,.08);
  border-radius: 23rpx;
  text-align: center;
}
.empty text {
  font-size: 19rpx;
  line-height: 1.6;
  color: rgba(255,255,255,.4);
}
.map-entry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 32rpx;
  padding: 24rpx;
  border: 1rpx solid rgba(255,255,255,.1);
  border-radius: 24rpx;
  background: rgba(255,255,255,.04);
}
.map-title {
  display: block;
  font-size: 24rpx;
  font-weight: 700;
  color: #fff;
}
.map-note {
  display: block;
  margin-top: 6rpx;
  font-size: 17rpx;
  color: rgba(255,255,255,.4);
}
.map-arrow {
  font-size: 40rpx;
  color: rgba(255,255,255,.36);
}
</style>
