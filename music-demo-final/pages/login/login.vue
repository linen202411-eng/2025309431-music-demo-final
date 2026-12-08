<template>
  <view class="page">
    <view class="hero">
      <text class="eyebrow">MUSIC CLOUD</text>
      <text class="title">{{ mode === 'login' ? '登录练习账号' : '创建练习账号' }}</text>
      <text class="subtitle">账号与云端收藏仅用于课程演示，请勿填写真实密码。</text>
    </view>

    <view class="mode-tabs">
      <view class="mode-tab" :class="{ active: mode === 'login' }" @tap="changeMode('login')">
        <text>登录</text>
      </view>
      <view class="mode-tab" :class="{ active: mode === 'register' }" @tap="changeMode('register')">
        <text>注册</text>
      </view>
    </view>

    <form class="form-card" @submit="onSubmit">
      <view class="field">
        <text class="label">练习账号 <text class="required">必填</text></text>
        <input
          v-model="form.username"
          class="input"
          type="text"
          maxlength="20"
          placeholder="4-20位字母、数字、下划线或短横线"
          placeholder-class="placeholder"
          @input="clearError"
        />
      </view>

      <view class="field">
        <text class="label">密码 <text class="required">必填</text></text>
        <view class="password-row">
          <input
            v-model="form.password"
            class="input password-input"
            :password="!showPassword"
            type="text"
            maxlength="32"
            placeholder="6-32位字符"
            placeholder-class="placeholder"
            @input="clearError"
          />
          <view class="password-toggle" @tap="showPassword = !showPassword">
            <text>{{ showPassword ? '隐藏' : '显示' }}</text>
          </view>
        </view>
      </view>

      <view v-if="mode === 'register'" class="field">
        <text class="label">确认密码 <text class="required">必填</text></text>
        <input
          v-model="form.confirmPassword"
          class="input"
          :password="!showPassword"
          type="text"
          maxlength="32"
          placeholder="请再次输入密码"
          placeholder-class="placeholder"
          @input="clearError"
        />
      </view>

      <view class="policy">
        <text>注册后，收藏、播放历史和自建歌单会保存到练习用 uniCloud 服务空间。</text>
      </view>

      <view v-if="errorMessage" class="error-card">
        <text class="error-title">操作未完成</text>
        <text class="error-message">{{ errorMessage }}</text>
      </view>

      <button class="submit" form-type="submit" :disabled="submitting" :loading="submitting">
        {{ submitting ? '处理中…' : (mode === 'login' ? '登录' : '注册并登录') }}
      </button>
    </form>

    <view class="security-note">
      <text>安全说明</text>
      <text class="security-copy">密码仅以 scrypt 加盐哈希保存在云端；日志与页面预览均不输出密码原文。退出登录后，云端个人数据不会自动播放。</text>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      mode: 'login',
      form: {
        username: '',
        password: '',
        confirmPassword: ''
      },
      showPassword: false,
      submitting: false,
      errorMessage: '',
      redirect: ''
    }
  },
  onLoad(options) {
    this.mode = options.mode === 'register' ? 'register' : 'login'
    const redirect = options.redirect ? decodeURIComponent(options.redirect) : ''
    // 只接收站内页面路径，避免把登录成功后的跳转变成外部地址。
    this.redirect = redirect.startsWith('/pages/') ? redirect : ''
  },
  methods: {
    changeMode(mode) {
      if (this.submitting || mode === this.mode) return
      this.mode = mode
      this.form.password = ''
      this.form.confirmPassword = ''
      this.showPassword = false
      this.errorMessage = ''
    },
    clearError() {
      if (this.errorMessage) {
        this.errorMessage = ''
      }
    },
    validate() {
      const username = String(this.form.username || '').trim()
      const password = String(this.form.password || '')
      if (!/^[A-Za-z0-9_-]{4,20}$/.test(username)) {
        return '账号需为4-20位字母、数字、下划线或短横线'
      }
      if (password.length < 6 || password.length > 32) {
        return '密码长度需为6-32位'
      }
      if (this.mode === 'register' && password !== this.form.confirmPassword) {
        return '两次输入的密码不一致'
      }
      return ''
    },
    async onSubmit() {
      if (this.submitting) return
      const validationMessage = this.validate()
      if (validationMessage) {
        this.errorMessage = validationMessage
        return
      }

      this.submitting = true
      this.errorMessage = ''
      const username = this.form.username.trim()
      const password = this.form.password
      try {
        if (this.mode === 'login') {
          await this.$session.login(username, password)
        } else {
          await this.$session.register(username, password)
        }
        this.form.password = ''
        this.form.confirmPassword = ''
        await this.$store.activateCloud(this.$session.getUser())
        uni.showToast({ title: this.mode === 'login' ? '登录成功' : '注册成功', icon: 'success' })
        this.finish()
      } catch (error) {
        this.errorMessage = error && error.message
          ? error.message
          : '操作失败，请稍后重试'
      } finally {
        this.submitting = false
      }
    },
    finish() {
      setTimeout(() => {
        if (this.redirect) {
          uni.reLaunch({
            url: this.redirect,
            fail: () => uni.reLaunch({ url: '/pages/discover/discover' })
          })
          return
        }
        uni.navigateBack({
          fail: () => uni.reLaunch({ url: '/pages/discover/discover' })
        })
      }, 350)
    }
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: 42rpx 34rpx calc(env(safe-area-inset-bottom) + 40rpx);
  background:
    radial-gradient(circle at 80% 5%, rgba(240,152,107,.22), transparent 30%),
    linear-gradient(165deg, #191a2e, #0d1020 62%);
}
.hero {
  padding: 18rpx 4rpx 32rpx;
}
.eyebrow {
  display: block;
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 4rpx;
  color: #ffc684;
}
.title {
  display: block;
  margin-top: 16rpx;
  font-size: 50rpx;
  font-weight: 700;
  color: #fff;
}
.subtitle {
  display: block;
  margin-top: 18rpx;
  font-size: 21rpx;
  line-height: 1.65;
  color: rgba(255,255,255,.52);
}
.mode-tabs {
  display: flex;
  padding: 7rpx;
  border: 1rpx solid rgba(255,255,255,.08);
  border-radius: 999rpx;
  background: rgba(255,255,255,.04);
}
.mode-tab {
  display: flex;
  height: 68rpx;
  flex: 1;
  align-items: center;
  justify-content: center;
  border-radius: 999rpx;
}
.mode-tab text {
  font-size: 22rpx;
  color: rgba(255,255,255,.54);
}
.mode-tab.active {
  background: rgba(255,189,121,.96);
}
.mode-tab.active text {
  font-weight: 700;
  color: #181b2c;
}
.form-card {
  margin-top: 24rpx;
  padding: 30rpx;
  border: 1rpx solid rgba(255,255,255,.09);
  border-radius: 28rpx;
  background: rgba(255,255,255,.045);
}
.field {
  margin-bottom: 26rpx;
}
.label {
  display: block;
  margin-bottom: 12rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: rgba(255,255,255,.84);
}
.required {
  margin-left: 8rpx;
  font-size: 16rpx;
  font-weight: 400;
  color: #f5a385;
}
.input {
  height: 82rpx;
  padding: 0 24rpx;
  border: 1rpx solid rgba(255,255,255,.11);
  border-radius: 18rpx;
  background: rgba(7,10,20,.42);
  color: #fff;
  font-size: 23rpx;
}
.placeholder {
  color: rgba(255,255,255,.28);
}
.password-row {
  position: relative;
}
.password-input {
  padding-right: 116rpx;
}
.password-toggle {
  position: absolute;
  top: 0;
  right: 0;
  display: flex;
  width: 108rpx;
  height: 82rpx;
  align-items: center;
  justify-content: center;
}
.password-toggle text {
  font-size: 19rpx;
  color: #ffc999;
}
.policy {
  margin: 2rpx 0 24rpx;
  padding: 20rpx 22rpx;
  border-radius: 18rpx;
  background: rgba(255,189,121,.07);
}
.policy text {
  font-size: 18rpx;
  line-height: 1.6;
  color: rgba(255,255,255,.48);
}
.error-card {
  margin-bottom: 22rpx;
  padding: 20rpx;
  border: 1rpx solid rgba(255,147,126,.32);
  border-radius: 18rpx;
  background: rgba(132,54,55,.2);
}
.error-title {
  display: block;
  font-size: 20rpx;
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
.submit {
  height: 86rpx;
  border-radius: 999rpx;
  background: linear-gradient(145deg,#ffd49b,#f08d74);
  font-size: 24rpx;
  font-weight: 700;
  line-height: 86rpx;
  color: #171a2a;
}
.submit[disabled] {
  opacity: .6;
}
.security-note {
  margin-top: 28rpx;
  padding: 0 8rpx;
}
.security-note > text:first-child {
  display: block;
  font-size: 20rpx;
  font-weight: 600;
  color: rgba(255,255,255,.72);
}
.security-copy {
  display: block;
  margin-top: 9rpx;
  font-size: 17rpx;
  line-height: 1.7;
  color: rgba(255,255,255,.36);
}
</style>
