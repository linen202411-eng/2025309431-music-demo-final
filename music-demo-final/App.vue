<script>
import session from './common/session.js'
import store from './common/store.js'

export default {
  onLaunch() {
    console.info('[music-demo-final] 应用启动')
    this.bootstrapSession()
  },
  onShow() {
    console.info('[music-demo-final] 应用进入前台')
  },
  onHide() {
    console.info('[music-demo-final] 应用进入后台')
    this.$audio.pause('app-background')
  },
  methods: {
    async bootstrapSession() {
      await store.restore()
      const local = session.restore()
      if (!local.token || !local.user) {
        await store.useGuest({ reload: false })
        return
      }

      // 先使用按账号隔离的本地镜像，避免弱网时页面空白。
      await store.activateCloud(local.user, { refresh: false })
      session.validate()
        .then(user => store.activateCloud(user))
        .catch(error => {
          if (error && error.code === 'UNAUTHORIZED') {
            session.clear()
            return store.useGuest()
          }
          console.warn('[session] 登录状态校验失败，保留本地镜像', error)
          return store.refreshCloud({ silent: true })
        })
    }
  }
}
</script>

<style>
page {
  height: 100%;
  background: #0d1020;
  color: #ffffff;
  font-family: "PingFang SC", "Microsoft YaHei", sans-serif;
}

view,
text,
image,
button,
input,
textarea,
scroll-view,
swiper,
swiper-item,
slider,
map,
label,
checkbox,
radio {
  box-sizing: border-box;
}

button::after {
  border: 0;
}
</style>
