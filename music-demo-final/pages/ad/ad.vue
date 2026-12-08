<template>
  <view class="ad-page">
    <swiper class="ad-swiper" :autoplay="true" :circular="true" :interval="2600" :duration="520" @change="onChange">
      <swiper-item v-for="item in ads" :key="item.id">
        <image class="ad-image" :src="item.image" mode="aspectFill"></image>
        <view class="shade"></view>
      </swiper-item>
    </swiper>
    <view class="topbar" :style="{ top: topbarTop + 'px' }">
      <view class="brand"><text>MUSIC MAP</text></view>
      <view class="countdown" @tap="enterHome"><text>{{ remainingSeconds }}s 跳过</text></view>
    </view>
    <view class="footer">
      <text class="title">从校园地点\n发现适合此刻的歌</text>
      <text class="subtitle">广告结束后进入发现页，可继续试听本地歌曲。</text>
      <view class="enter" @tap="enterHome"><text>立即进入</text></view>
    </view>
  </view>
</template>

<script>
import { getCustomNavTop } from '../../common/ui.js'

export default {
  data() {
    return {
      ads: [
        { id: 1, image: '/static/ads/1.png' },
        { id: 2, image: '/static/ads/2.png' },
        { id: 3, image: '/static/ads/3.png' }
      ],
      current: 0,
      remainingSeconds: 8,
      deadlineAt: 0,
      timer: null,
      isLeaving: false,
      topbarTop: 12
    }
  },
  onLoad() {
    this.topbarTop = getCustomNavTop()
    this.deadlineAt = Date.now() + 8000
    this.sync()
    this.start()
  },
  onShow() {
    if (!this.isLeaving && this.deadlineAt) {
      this.sync()
      this.start()
    }
  },
  onHide() {
    this.clear()
  },
  onUnload() {
    this.clear()
  },
  methods: {
    start() {
      this.clear()
      this.timer = setInterval(() => this.sync(), 250)
    },
    sync() {
      const remaining = Math.max(0, Math.ceil((this.deadlineAt - Date.now()) / 1000))
      this.remainingSeconds = remaining
      if (remaining <= 0) {
        this.enterHome()
      }
    },
    clear() {
      if (this.timer) {
        clearInterval(this.timer)
        this.timer = null
      }
    },
    onChange(event) {
      this.current = event.detail.current
    },
    enterHome() {
      if (this.isLeaving) return
      this.isLeaving = true
      this.clear()
      uni.reLaunch({
        url: '/pages/discover/discover',
        fail: () => {
          this.isLeaving = false
          uni.showToast({ title: '进入失败，请重试', icon: 'none' })
        }
      })
    }
  }
}
</script>

<style scoped>
.ad-page {
  position: relative;
  width: 100%;
  height: 100vh;
  overflow: hidden;
  background: #080d19;
}
.ad-swiper,
.ad-image,
.shade {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 100%;
}
.shade {
  background: linear-gradient(180deg, rgba(4,8,18,.62), rgba(4,8,18,.05) 35%, rgba(4,8,18,.9));
}
.topbar {
  position: absolute;
  right: 36rpx;
  left: 36rpx;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.brand text {
  font-size: 22rpx;
  font-weight: 700;
  color: rgba(255,255,255,.85);
  letter-spacing: 3rpx;
}
.countdown {
  padding: 12rpx 22rpx;
  border: 1rpx solid rgba(255,255,255,.2);
  border-radius: 999rpx;
  background: rgba(8,14,26,.6);
}
.countdown text {
  font-size: 20rpx;
  color: #fff;
}
.footer {
  position: absolute;
  right: 46rpx;
  bottom: calc(env(safe-area-inset-bottom) + 46rpx);
  left: 46rpx;
  z-index: 3;
}
.title {
  display: block;
  max-width: 620rpx;
  font-size: 54rpx;
  font-weight: 700;
  line-height: 1.25;
  color: #fff;
  white-space: pre-line;
}
.subtitle {
  display: block;
  margin-top: 20rpx;
  max-width: 560rpx;
  font-size: 24rpx;
  line-height: 1.6;
  color: rgba(255,255,255,.7);
}
.enter {
  display: inline-flex;
  margin-top: 36rpx;
  padding: 20rpx 38rpx;
  border-radius: 999rpx;
  background: #ffbd79;
}
.enter text {
  font-size: 24rpx;
  font-weight: 700;
  color: #171b2c;
}
</style>
