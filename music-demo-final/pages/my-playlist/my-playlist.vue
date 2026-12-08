<template>
  <view class="page">
    <view class="hero">
      <text class="eyebrow">{{ isEdit ? 'EDIT PLAYLIST' : 'NEW PLAYLIST' }}</text>
      <text class="title">{{ isEdit ? '编辑云歌单' : '创建云歌单' }}</text>
      <text class="subtitle">歌单保存在 uniCloud，并与当前练习账号绑定。</text>
    </view>

    <view v-if="!loggedIn" class="state-card">
      <text class="state-title">请先登录</text>
      <text class="state-copy">云歌单需要登录后才能创建和修改。</text>
      <view class="primary-action" @tap="goLogin"><text>前往登录</text></view>
    </view>

    <template v-else>
      <view v-if="loading" class="state-card">
        <text class="state-title">正在读取歌单…</text>
        <text class="state-copy">请稍候，页面不会在确认前修改数据。</text>
      </view>

      <view v-else class="form-card">
        <view class="field">
          <text class="label">歌单名称 <text class="required">必填，最多30字</text></text>
          <input
            v-model="form.title"
            class="input"
            maxlength="30"
            placeholder="例如：通勤时的轻快节拍"
            placeholder-class="placeholder"
            @input="clearError"
          />
        </view>

        <view class="field">
          <text class="label">歌单简介 <text class="optional">可选，最多100字</text></text>
          <textarea
            v-model="form.description"
            class="textarea"
            maxlength="100"
            placeholder="说明这个歌单适合什么场景"
            placeholder-class="placeholder"
            @input="clearError"
          ></textarea>
          <text class="counter">{{ form.description.length }}/100</text>
        </view>

        <view class="song-head">
          <text class="label">选择歌曲 <text class="required">至少1首</text></text>
          <text class="selected-count">已选 {{ selectedIds.length }} 首</text>
        </view>

        <checkbox-group class="song-list" @change="onTracksChange">
          <label v-for="track in tracks" :key="track.id" class="song-option">
            <checkbox
              :value="track.id"
              :checked="isSelected(track.id)"
              color="#f0986b"
              class="checkbox"
            />
            <image class="cover" :src="track.cover" mode="aspectFill"></image>
            <view class="meta">
              <text class="name">{{ track.title }}</text>
              <text class="artist">{{ track.artist }}</text>
            </view>
          </label>
        </checkbox-group>

        <view v-if="errorMessage" class="error-card">
          <text class="error-title">操作未完成</text>
          <text class="error-message">{{ errorMessage }}</text>
        </view>

        <button class="save-button" :disabled="saving" :loading="saving" @tap="save">
          {{ saving ? '正在保存…' : (isEdit ? '保存修改' : '创建歌单') }}
        </button>

        <view v-if="isEdit" class="danger-action" @tap="confirmDelete">
          <text>删除这个歌单</text>
        </view>
      </view>
    </template>

    <view class="tip-card">
      <text class="tip-title">数据说明</text>
      <text class="tip-copy">保存成功后才会更新列表。请求使用稳定歌曲 ID，不依赖数组下标；同一账号重复提交会通过 requestId 避免重复创建。</text>
    </view>
    <mini-player></mini-player>
  </view>
</template>

<script>
import { tracks } from '../../common/data.js'
import { createRequestId } from '../../common/cloud.js'

export default {
  components: {
    miniPlayer: () => import('../../components/mini-player.vue')
  },
  data() {
    return {
      tracks,
      playlistId: '',
      requestId: createRequestId('playlist'),
      form: {
        title: '',
        description: ''
      },
      selectedIds: [],
      loggedIn: false,
      loading: false,
      saving: false,
      deleting: false,
      errorMessage: ''
    }
  },
  computed: {
    isEdit() {
      return Boolean(this.playlistId)
    }
  },
  onLoad(options) {
    this.playlistId = options.id || ''
    this.loggedIn = this.$store.isCloudMode() && this.$session.hasToken()
    if (!this.loggedIn) return
    if (this.isEdit) {
      this.loadPlaylist()
    }
  },
  methods: {
    async loadPlaylist() {
      this.loading = true
      this.errorMessage = ''
      try {
        const item = await this.$store.getPlaylistDetail(this.playlistId)
        this.form.title = item.title || ''
        this.form.description = item.description || ''
        this.selectedIds = Array.isArray(item.trackIds)
          ? item.trackIds.filter(id => tracks.some(track => track.id === id))
          : []
      } catch (error) {
        this.errorMessage = error && error.message
          ? error.message
          : '歌单加载失败'
      } finally {
        this.loading = false
      }
    },
    isSelected(id) {
      return this.selectedIds.indexOf(id) > -1
    },
    onTracksChange(event) {
      this.selectedIds = Array.isArray(event.detail.value)
        ? event.detail.value.slice()
        : []
      this.clearError()
    },
    clearError() {
      if (this.errorMessage) {
        this.errorMessage = ''
      }
    },
    validate() {
      const title = String(this.form.title || '').trim()
      if (!title) return '请填写歌单名称'
      if (title.length > 30) return '歌单名称最多30个字符'
      if (String(this.form.description || '').trim().length > 100) {
        return '歌单简介最多100个字符'
      }
      if (!this.selectedIds.length) return '请至少选择一首歌曲'
      if (this.selectedIds.length > 20) return '一个歌单最多选择20首歌曲'
      return ''
    },
    async save() {
      if (this.saving) return
      const message = this.validate()
      if (message) {
        this.errorMessage = message
        return
      }

      this.saving = true
      this.errorMessage = ''
      const payload = {
        title: this.form.title.trim(),
        description: String(this.form.description || '').trim(),
        trackIds: this.selectedIds.slice()
      }
      try {
        if (this.isEdit) {
          await this.$store.updatePlaylist({
            id: this.playlistId,
            ...payload
          })
        } else {
          await this.$store.createPlaylist({
            requestId: this.requestId,
            ...payload
          })
        }
        uni.showToast({ title: this.isEdit ? '修改成功' : '创建成功', icon: 'success' })
        setTimeout(() => {
          uni.navigateBack({
            fail: () => uni.reLaunch({ url: '/pages/my/my' })
          })
        }, 350)
      } catch (error) {
        this.errorMessage = error && error.message
          ? error.message
          : '保存失败，请稍后重试'
      } finally {
        this.saving = false
      }
    },
    confirmDelete() {
      if (this.deleting) return
      uni.showModal({
        title: '删除歌单',
        content: '删除后无法恢复，是否继续？',
        confirmText: '删除',
        confirmColor: '#d9685e',
        success: result => {
          if (result.confirm) {
            this.deletePlaylist()
          }
        }
      })
    },
    async deletePlaylist() {
      if (this.deleting) return
      this.deleting = true
      this.errorMessage = ''
      try {
        await this.$store.deletePlaylist(this.playlistId)
        uni.showToast({ title: '已删除', icon: 'success' })
        setTimeout(() => {
          uni.navigateBack({
            fail: () => uni.reLaunch({ url: '/pages/my/my' })
          })
        }, 350)
      } catch (error) {
        this.errorMessage = error && error.message
          ? error.message
          : '删除失败，请稍后重试'
      } finally {
        this.deleting = false
      }
    },
    goLogin() {
      uni.navigateTo({
        url: '/pages/login/login?mode=login&redirect=' + encodeURIComponent('/pages/my/my')
      })
    }
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: 38rpx 32rpx 190rpx;
  background:
    radial-gradient(circle at 85% 0, rgba(240,152,107,.16), transparent 24%),
    #0d1020;
}
.hero {
  padding: 4rpx 4rpx 28rpx;
}
.eyebrow {
  display: block;
  font-size: 17rpx;
  font-weight: 700;
  letter-spacing: 4rpx;
  color: #ffc684;
}
.title {
  display: block;
  margin-top: 13rpx;
  font-size: 46rpx;
  font-weight: 700;
  color: #fff;
}
.subtitle {
  display: block;
  margin-top: 13rpx;
  font-size: 20rpx;
  line-height: 1.6;
  color: rgba(255,255,255,.46);
}
.form-card,
.state-card,
.tip-card {
  border: 1rpx solid rgba(255,255,255,.09);
  border-radius: 26rpx;
  background: rgba(255,255,255,.04);
}
.form-card {
  padding: 28rpx;
}
.state-card {
  padding: 48rpx 32rpx;
  text-align: center;
}
.state-title {
  display: block;
  font-size: 28rpx;
  font-weight: 700;
  color: #fff;
}
.state-copy {
  display: block;
  margin-top: 12rpx;
  font-size: 19rpx;
  line-height: 1.6;
  color: rgba(255,255,255,.44);
}
.primary-action {
  display: inline-flex;
  margin-top: 28rpx;
  padding: 18rpx 34rpx;
  border-radius: 999rpx;
  background: #ffbd79;
}
.primary-action text {
  font-size: 21rpx;
  font-weight: 700;
  color: #181b2c;
}
.field {
  position: relative;
  margin-bottom: 28rpx;
}
.label {
  display: block;
  margin-bottom: 12rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: rgba(255,255,255,.82);
}
.required,
.optional {
  margin-left: 8rpx;
  font-size: 16rpx;
  font-weight: 400;
}
.required {
  color: #f5a385;
}
.optional {
  color: rgba(255,255,255,.34);
}
.input,
.textarea {
  width: 100%;
  padding: 0 22rpx;
  border: 1rpx solid rgba(255,255,255,.11);
  border-radius: 17rpx;
  background: rgba(7,10,20,.42);
  color: #fff;
  font-size: 22rpx;
}
.input {
  height: 78rpx;
}
.textarea {
  height: 150rpx;
  padding-top: 18rpx;
  line-height: 1.5;
}
.placeholder {
  color: rgba(255,255,255,.28);
}
.counter {
  position: absolute;
  right: 14rpx;
  bottom: 10rpx;
  font-size: 16rpx;
  color: rgba(255,255,255,.28);
}
.song-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4rpx;
}
.selected-count {
  padding-bottom: 12rpx;
  font-size: 17rpx;
  color: #ffc999;
}
.song-list {
  border: 1rpx solid rgba(255,255,255,.08);
  border-radius: 20rpx;
  overflow: hidden;
}
.song-option {
  display: flex;
  align-items: center;
  padding: 17rpx 15rpx;
  border-bottom: 1rpx solid rgba(255,255,255,.055);
}
.song-option:last-child {
  border-bottom: 0;
}
.checkbox {
  transform: scale(.8);
}
.cover {
  width: 68rpx;
  height: 68rpx;
  flex: 0 0 68rpx;
  margin-left: 4rpx;
  border-radius: 14rpx;
}
.meta {
  min-width: 0;
  flex: 1;
  margin-left: 16rpx;
}
.name {
  display: block;
  overflow: hidden;
  font-size: 22rpx;
  color: #fff;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.artist {
  display: block;
  margin-top: 5rpx;
  font-size: 17rpx;
  color: rgba(255,255,255,.4);
}
.error-card {
  margin-top: 24rpx;
  padding: 20rpx;
  border: 1rpx solid rgba(255,147,126,.32);
  border-radius: 18rpx;
  background: rgba(132,54,55,.2);
}
.error-title {
  display: block;
  font-size: 19rpx;
  font-weight: 600;
  color: #ffc0ac;
}
.error-message {
  display: block;
  margin-top: 7rpx;
  font-size: 18rpx;
  line-height: 1.55;
  color: rgba(255,255,255,.58);
}
.save-button {
  height: 82rpx;
  margin-top: 28rpx;
  border-radius: 999rpx;
  background: linear-gradient(145deg,#ffd49b,#f08d74);
  font-size: 23rpx;
  font-weight: 700;
  line-height: 82rpx;
  color: #171a2a;
}
.save-button[disabled] {
  opacity: .6;
}
.danger-action {
  margin-top: 22rpx;
  text-align: center;
}
.danger-action text {
  font-size: 19rpx;
  color: #ef9c8d;
}
.tip-card {
  margin-top: 24rpx;
  padding: 22rpx 24rpx;
}
.tip-title {
  display: block;
  font-size: 19rpx;
  font-weight: 600;
  color: rgba(255,255,255,.7);
}
.tip-copy {
  display: block;
  margin-top: 8rpx;
  font-size: 17rpx;
  line-height: 1.65;
  color: rgba(255,255,255,.34);
}
</style>
