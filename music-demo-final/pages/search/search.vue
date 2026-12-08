<template>
  <view class="page">
    <view class="search-box">
      <input v-model="keyword" class="input" placeholder="输入歌曲名或歌手名" confirm-type="search" @confirm="doSearch" />
      <view class="button" @tap="doSearch"><text>搜索</text></view>
    </view>
    <view v-if="searched" class="result-head">
      <text>搜索结果：{{ results.length }}首</text>
    </view>
    <view v-if="searched && !results.length" class="empty">
      <text>{{ emptyMessage }}</text>
    </view>
    <view class="list">
      <view v-for="track in results" :key="track.id" class="item" @tap="playTrack(track.id)">
        <image class="cover" :src="track.cover" mode="aspectFill"></image>
        <view class="meta">
          <text class="name">{{ track.title }}</text>
          <text class="artist">{{ track.artist }}</text>
        </view>
        <text class="play">播放</text>
      </view>
    </view>
    <mini-player></mini-player>
  </view>
</template>

<script>
import { tracks } from '../../common/data.js'

export default {
  components: {
    miniPlayer: () => import('../../components/mini-player.vue')
  },
  data() {
    return {
      keyword: '',
      results: [],
      searched: false
    }
  },
  computed: {
    emptyMessage() {
      return String(this.keyword || '').trim()
        ? '没有找到相关歌曲，请更换关键词。'
        : '请输入歌曲名或歌手名后再搜索。'
    }
  },
  methods: {
    doSearch() {
      const word = String(this.keyword || '').trim().toLowerCase()
      if (!word) {
        this.results = []
        this.searched = true
        uni.showToast({ title: '请输入歌曲名或歌手名', icon: 'none' })
        return
      }
      this.results = tracks.filter(track => {
        // 搜索使用歌曲名和歌手名；空关键词给出明确提示，不返回全部歌曲。
        return track.title.toLowerCase().indexOf(word) > -1 ||
          track.artist.toLowerCase().indexOf(word) > -1
      })
      this.searched = true
    },
    playTrack(id) {
      this.$audio.setTrack(id)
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
.search-box {
  display: flex;
}
.input {
  height: 78rpx;
  flex: 1;
  padding: 0 26rpx;
  border: 1rpx solid rgba(255,255,255,.12);
  border-radius: 999rpx;
  background: rgba(255,255,255,.05);
  color: #fff;
  font-size: 22rpx;
}
.button {
  width: 118rpx;
  height: 78rpx;
  margin-left: 16rpx;
  border-radius: 999rpx;
  background: #ffbd79;
  display: flex;
  align-items: center;
  justify-content: center;
}
.button text {
  font-size: 21rpx;
  font-weight: 700;
  color: #181b2c;
}
.result-head {
  margin: 30rpx 0 16rpx;
}
.result-head text {
  font-size: 19rpx;
  color: rgba(255,255,255,.45);
}
.list {
  border: 1rpx solid rgba(255,255,255,.08);
  border-radius: 24rpx;
  background: rgba(255,255,255,.03);
  overflow: hidden;
}
.item {
  display: flex;
  align-items: center;
  padding: 18rpx;
  border-bottom: 1rpx solid rgba(255,255,255,.05);
}
.item:last-child {
  border-bottom: 0;
}
.cover {
  width: 76rpx;
  height: 76rpx;
  flex: 0 0 76rpx;
  border-radius: 16rpx;
}
.meta {
  min-width: 0;
  flex: 1;
  margin-left: 18rpx;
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
.play {
  padding: 10rpx 18rpx;
  border-radius: 999rpx;
  background: rgba(240,152,107,.16);
  color: #ffc9a0;
  font-size: 18rpx;
}
.empty {
  margin-top: 24rpx;
  padding: 60rpx 30rpx;
  border: 1rpx solid rgba(255,255,255,.08);
  border-radius: 24rpx;
  text-align: center;
}
.empty text {
  font-size: 21rpx;
  color: rgba(255,255,255,.45);
}
</style>
