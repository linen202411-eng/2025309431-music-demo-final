<template>
  <view class="page">
    <view v-if="loading" class="state-card">
      <text class="state-title">正在读取歌单…</text>
      <text class="state-copy">云歌单会在服务器返回后显示，不会先用空列表覆盖。</text>
    </view>

    <view v-else-if="errorMessage" class="state-card">
      <text class="state-title">歌单加载失败</text>
      <text class="state-copy">{{ errorMessage }}</text>
      <view v-if="isCloud" class="retry-action" @tap="loadCloudPlaylist"><text>重试</text></view>
    </view>

    <template v-else-if="playlist">
      <view class="header">
        <image class="cover" :src="playlist.cover" mode="aspectFill"></image>
        <view class="meta">
          <view class="source-row">
            <text class="source">{{ isCloud ? '我的云歌单' : '公共推荐歌单' }}</text>
            <text v-if="isCloud" class="edit" @tap="openEditor">编辑</text>
          </view>
          <text class="title">{{ playlist.title }}</text>
          <text class="desc">{{ playlist.description || '暂无简介' }}</text>
          <view class="play-all" @tap="playFirst"><text>播放全部 · {{ playlistTracks.length }}首</text></view>
        </view>
      </view>

      <view v-if="playlistTracks.length" class="list">
        <view v-for="(track, index) in playlistTracks" :key="track.id" class="item" @tap="playTrack(track.id)">
          <text class="index">{{ index + 1 }}</text>
          <view class="meta">
            <text class="name">{{ track.title }}</text>
            <text class="artist">{{ track.artist }}</text>
          </view>
          <image
            class="like"
            :class="{ liked: isFavorite(track.id) }"
            src="/static/player/like.png"
            mode="aspectFit"
            @tap.stop="toggleFavorite(track.id)"
          ></image>
        </view>
      </view>
      <view v-else class="empty"><text>该歌单暂无有效歌曲。</text></view>
    </template>

    <view v-else class="empty"><text>歌单不存在或已删除。</text></view>
    <mini-player></mini-player>
  </view>
</template>

<script>
import { playlists, findTrackById } from '../../common/data.js'
import store from '../../common/store.js'

export default {
  components: {
    miniPlayer: () => import('../../components/mini-player.vue')
  },
  data() {
    return {
      playlistId: '',
      source: 'public',
      playlist: null,
      loading: false,
      errorMessage: '',
      favoriteIds: [],
      favoriteBusyId: ''
    }
  },
  computed: {
    isCloud() {
      return this.source === 'cloud'
    },
    playlistTracks() {
      if (!this.playlist || !Array.isArray(this.playlist.trackIds)) return []
      return this.playlist.trackIds
        .map(id => findTrackById(id))
        .filter(Boolean)
    }
  },
  onLoad(options) {
    // 页面参数在onLoad中为字符串；歌单使用业务主键/云主键，不使用数组下标。
    this.playlistId = options.id || ''
    this.source = options.source === 'cloud' ? 'cloud' : 'public'
    if (this.isCloud) {
      this.loadCloudPlaylist()
    } else {
      this.playlist = playlists.find(item => item.id === this.playlistId) || null
    }
  },
  onShow() {
    this.syncFavorites()
    this.unsubscribe = store.subscribe(() => this.syncFavorites())
  },
  onHide() {
    if (this.unsubscribe) this.unsubscribe()
  },
  onUnload() {
    if (this.unsubscribe) this.unsubscribe()
  },
  methods: {
    async loadCloudPlaylist() {
      if (!this.playlistId) {
        this.errorMessage = '缺少歌单主键'
        return
      }
      if (!store.isCloudMode()) {
        this.errorMessage = '登录状态已失效，请重新登录后查看云歌单'
        return
      }
      this.loading = true
      this.errorMessage = ''
      try {
        const item = await store.getPlaylistDetail(this.playlistId)
        const firstTrack = item.trackIds && item.trackIds.length
          ? findTrackById(item.trackIds[0])
          : null
        this.playlist = {
          ...item,
          cover: firstTrack ? firstTrack.cover : '/static/images/record.png'
        }
      } catch (error) {
        this.errorMessage = error && error.message
          ? error.message
          : '歌单加载失败'
      } finally {
        this.loading = false
      }
    },
    syncFavorites() {
      this.favoriteIds = store.state.favoriteIds.slice()
    },
    isFavorite(id) {
      return this.favoriteIds.indexOf(id) > -1
    },
    playFirst() {
      if (!this.playlistTracks.length) {
        uni.showToast({ title: '歌单暂无歌曲', icon: 'none' })
        return
      }
      this.playTrack(this.playlistTracks[0].id)
    },
    playTrack(id) {
      if (!findTrackById(id)) {
        uni.showToast({ title: '歌曲不存在', icon: 'none' })
        return
      }
      this.$audio.setTrack(id)
    },
    toggleFavorite(id) {
      if (this.favoriteBusyId) return
      if (!store.isCloudMode()) {
        uni.showModal({
          title: '收藏到云端',
          content: '当前为游客模式。登录后可跨设备同步；也可以先只保存在本机。',
          confirmText: '本机收藏',
          cancelText: '去登录',
          success: result => {
            if (result.confirm) {
              this.commitFavorite(id)
            } else if (result.cancel) {
              uni.navigateTo({ url: '/pages/login/login?mode=login' })
            }
          }
        })
        return
      }
      this.commitFavorite(id)
    },
    async commitFavorite(id) {
      if (this.favoriteBusyId) return
      this.favoriteBusyId = id
      try {
        const favorite = await store.toggleFavorite(id)
        uni.showToast({
          title: favorite ? '已收藏' : '已取消收藏',
          icon: 'none'
        })
      } catch (error) {
        uni.showToast({ title: error.message || '收藏操作失败', icon: 'none' })
      } finally {
        this.favoriteBusyId = ''
      }
    },
    openEditor() {
      uni.navigateTo({
        url: '/pages/my-playlist/my-playlist?id=' + this.playlistId
      })
    }
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: 34rpx 32rpx 190rpx;
  background: #0d1020;
}
.header {
  display: flex;
  padding: 26rpx;
  border: 1rpx solid rgba(255,255,255,.08);
  border-radius: 28rpx;
  background: rgba(255,255,255,.04);
}
.cover {
  width: 190rpx;
  height: 190rpx;
  flex: 0 0 190rpx;
  border-radius: 20rpx;
}
.meta {
  min-width: 0;
  flex: 1;
  margin-left: 24rpx;
}
.source-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8rpx;
}
.source {
  font-size: 16rpx;
  font-weight: 600;
  color: #ffc684;
  letter-spacing: 1rpx;
}
.edit {
  padding: 8rpx 15rpx;
  border-radius: 999rpx;
  background: rgba(255,255,255,.06);
  font-size: 16rpx;
  color: rgba(255,255,255,.6);
}
.title {
  display: block;
  font-size: 34rpx;
  font-weight: 700;
  color: #fff;
}
.desc {
  display: block;
  margin-top: 12rpx;
  font-size: 20rpx;
  line-height: 1.5;
  color: rgba(255,255,255,.5);
}
.play-all {
  display: inline-flex;
  margin-top: 22rpx;
  padding: 16rpx 28rpx;
  border-radius: 999rpx;
  background: #ffbd79;
}
.play-all text {
  font-size: 20rpx;
  font-weight: 700;
  color: #181b2c;
}
.list {
  margin-top: 28rpx;
  border: 1rpx solid rgba(255,255,255,.08);
  border-radius: 24rpx;
  background: rgba(255,255,255,.03);
}
.item {
  display: flex;
  align-items: center;
  padding: 20rpx 18rpx;
  border-bottom: 1rpx solid rgba(255,255,255,.05);
}
.item:last-child {
  border-bottom: 0;
}
.index {
  width: 50rpx;
  color: rgba(255,255,255,.28);
  font-size: 20rpx;
  text-align: center;
}
.name {
  display: block;
  overflow: hidden;
  font-size: 24rpx;
  color: #fff;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.artist {
  display: block;
  margin-top: 6rpx;
  font-size: 18rpx;
  color: rgba(255,255,255,.4);
}
.like {
  width: 52rpx;
  height: 52rpx;
  margin-left: 16rpx;
  opacity: .35;
}
.like.liked {
  opacity: 1;
}
.state-card,
.empty {
  padding: 54rpx 30rpx;
  border: 1rpx solid rgba(255,255,255,.08);
  border-radius: 24rpx;
  background: rgba(255,255,255,.035);
  text-align: center;
}
.state-title {
  display: block;
  font-size: 26rpx;
  font-weight: 700;
  color: #fff;
}
.state-copy {
  display: block;
  margin-top: 12rpx;
  font-size: 19rpx;
  line-height: 1.6;
  color: rgba(255,255,255,.45);
}
.retry-action {
  display: inline-flex;
  margin-top: 24rpx;
  padding: 15rpx 30rpx;
  border-radius: 999rpx;
  background: #ffbd79;
}
.retry-action text {
  font-size: 19rpx;
  font-weight: 700;
  color: #181b2c;
}
.empty text {
  font-size: 21rpx;
  color: rgba(255,255,255,.45);
}
</style>
