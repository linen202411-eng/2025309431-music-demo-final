import Vue from 'vue'
import App from './App'
import audioBus from './common/audio-bus.js'
import store from './common/store.js'
import session from './common/session.js'

Vue.config.productionTip = false
Vue.prototype.$audio = audioBus
Vue.prototype.$store = store
Vue.prototype.$session = session
App.mpType = 'app'

const app = new Vue({
  ...App
})

app.$mount()
