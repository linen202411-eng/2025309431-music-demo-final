<template>
  <view class="page">
    <map
      id="music-map"
      class="music-map"
      :latitude="center.latitude"
      :longitude="center.longitude"
      :scale="15"
      :markers="markers"
      :show-location="false"
      @markertap="onMarkerTap"
    ></map>
    <view class="tools">
      <view class="tool" @tap="fitAllPoints"><text>显示全部地点</text></view>
      <view class="tool" @tap="getLocation"><text>我的位置</text></view>
    </view>
    <view class="detail">
      <text class="detail-title">{{ selectedPlace.name }}</text>
      <text class="detail-address">{{ selectedPlace.address }}</text>
      <view class="detail-action" @tap="openPlaylist(selectedPlace.playlistId)">
        <text>打开歌单：{{ selectedPlaylistTitle }}</text>
      </view>
    </view>
    <view class="place-list">
      <view
        v-for="place in places"
        :key="place.id"
        class="place-item"
        :class="{ active: place.id === selectedPlace.id }"
        @tap="selectPlace(place)"
      >
        <text class="place-name">{{ place.name }}</text>
        <text class="place-address">{{ place.address }}</text>
      </view>
    </view>
    <view v-if="locationError" class="error-card">
      <view class="error-copy">
        <text class="error-title">定位失败或已拒绝</text>
        <text class="error-message">{{ locationError }}</text>
      </view>
      <view class="retry" @tap="getLocation"><text>重试</text></view>
    </view>
    <mini-player></mini-player>
  </view>
</template>

<script>
import { mapPlaces, playlists } from '../../common/data.js'

export default {
  components: {
    miniPlayer: () => import('../../components/mini-player.vue')
  },
  data() {
    return {
      places: mapPlaces,
      selectedPlace: mapPlaces[0],
      center: {
        latitude: 26.0745,
        longitude: 119.298
      },
      markers: mapPlaces.map(place => ({
        id: place.markerId,
        latitude: place.latitude,
        longitude: place.longitude,
        title: place.name,
        iconPath: '/static/map/music-pin.png',
        width: 32,
        height: 40
      })),
      locationError: '',
      pageActive: true,
      locationRequestId: 0
    }
  },
  onLoad() {
    this.pageActive = true
  },
  onShow() {
    this.pageActive = true
  },
  onHide() {
    // 页面离开后使旧定位请求失效，避免迟到回调覆盖新页面状态。
    this.pageActive = false
    this.locationRequestId += 1
  },
  onUnload() {
    this.pageActive = false
    this.locationRequestId += 1
  },
  computed: {
    selectedPlaylistTitle() {
      const playlist = playlists.find(item => item.id === this.selectedPlace.playlistId)
      return playlist ? playlist.title : '未知歌单'
    }
  },
  methods: {
    onMarkerTap(event) {
      const markerId = event.detail && event.detail.markerId
      // markerId是数字主键，只负责地图标记点击；歌单仍使用playlistId业务id关联。
      const place = this.places.find(item => item.markerId === markerId)
      if (place) {
        this.selectPlace(place)
      }
    },
    selectPlace(place) {
      this.selectedPlace = place
      this.center = {
        latitude: place.latitude,
        longitude: place.longitude
      }
    },
    openPlaylist(id) {
      uni.navigateTo({ url: '/pages/playlist/playlist?id=' + id })
    },
    fitAllPoints() {
      const context = uni.createMapContext('music-map', this)
      const points = this.places.map(place => ({
        latitude: place.latitude,
        longitude: place.longitude
      }))
      context.includePoints({ points, padding: [80, 80, 80, 80] })
    },
    getLocation() {
      this.locationError = ''
      const requestId = ++this.locationRequestId
      uni.getLocation({
        type: 'gcj02',
        timeout: 6000,
        success: result => {
          if (!this.pageActive || requestId !== this.locationRequestId) return
          this.center = {
            latitude: result.latitude,
            longitude: result.longitude
          }
          uni.showToast({ title: '已定位到当前位置', icon: 'none' })
        },
        fail: error => {
          if (!this.pageActive || requestId !== this.locationRequestId) return
          this.locationError = (error && error.errMsg) || '无法获取定位'
          uni.showToast({ title: '定位失败，可继续选择地点', icon: 'none' })
        }
      })
    }
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: 30rpx 30rpx 190rpx;
  background: #0d1020;
}
.music-map {
  width: 100%;
  height: 480rpx;
  border-radius: 24rpx;
}
.tools {
  display: flex;
  margin-top: 20rpx;
}
.tool {
  display: flex;
  height: 70rpx;
  flex: 1;
  align-items: center;
  justify-content: center;
  border: 1rpx solid rgba(255,255,255,.12);
  border-radius: 999rpx;
  background: rgba(255,255,255,.05);
}
.tool:first-child {
  margin-right: 16rpx;
}
.tool text {
  font-size: 21rpx;
  color: rgba(255,255,255,.82);
}
.detail {
  margin-top: 24rpx;
  padding: 26rpx;
  border: 1rpx solid rgba(255,255,255,.09);
  border-radius: 24rpx;
  background: rgba(255,255,255,.04);
}
.detail-title {
  display: block;
  font-size: 31rpx;
  font-weight: 700;
  color: #fff;
}
.detail-address {
  display: block;
  margin-top: 10rpx;
  font-size: 19rpx;
  color: rgba(255,255,255,.45);
}
.detail-action {
  display: inline-flex;
  margin-top: 24rpx;
  padding: 16rpx 28rpx;
  border-radius: 999rpx;
  background: #ffbd79;
}
.detail-action text {
  font-size: 20rpx;
  font-weight: 700;
  color: #181b2c;
}
.place-list {
  margin-top: 22rpx;
}
.place-item {
  padding: 20rpx 24rpx;
  margin-bottom: 14rpx;
  border: 1rpx solid rgba(255,255,255,.08);
  border-radius: 20rpx;
  background: rgba(255,255,255,.03);
}
.place-item.active {
  border-color: rgba(255,189,121,.5);
  background: rgba(255,189,121,.1);
}
.place-name {
  display: block;
  font-size: 24rpx;
  font-weight: 600;
  color: #fff;
}
.place-address {
  display: block;
  margin-top: 6rpx;
  font-size: 18rpx;
  color: rgba(255,255,255,.42);
}
.error-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 20rpx;
  padding: 20rpx;
  border: 1rpx solid rgba(255,147,126,.3);
  border-radius: 20rpx;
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
  padding: 12rpx 20rpx;
  border-radius: 999rpx;
  background: #ffc184;
}
.retry text {
  font-size: 18rpx;
  color: #1b1d2a;
}
</style>
