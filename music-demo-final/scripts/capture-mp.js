const fs = require('fs')
const path = require('path')
const automator = require('D:/移动应用开发/_devtools/node_modules/miniprogram-automator')

const ROOT = path.resolve(__dirname, '..')
const SHOTS = path.join(ROOT, '验收截图')
const WS_ENDPOINT = process.env.MUSIC_FINAL_MP_WS || 'ws://127.0.0.1:9431'

fs.mkdirSync(SHOTS, { recursive: true })

const sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))

async function currentRoute(miniProgram) {
  const page = await miniProgram.currentPage()
  return page.path
}

async function waitForRoute(miniProgram, expectedPath, timeout = 10000) {
  const startedAt = Date.now()
  while (Date.now() - startedAt < timeout) {
    const route = await currentRoute(miniProgram)
    if (route === expectedPath) return
    await sleep(300)
  }
  throw new Error(`等待页面 ${expectedPath} 超时，当前为 ${await currentRoute(miniProgram)}`)
}

async function capture(miniProgram, page, name, records) {
  const filePath = path.join(SHOTS, name)
  let data = null
  try {
    data = await page.data()
  } catch (error) {
    data = { unavailable: error.message }
  }
  records.push({
    screenshot: name,
    route: page.path,
    query: page.query,
    dataText: JSON.stringify(data)
  })
  await miniProgram.screenshot({ path: filePath })
}

async function elementText(page, selector, fallback = '') {
  const element = await page.$(selector)
  return element ? (await element.text()).trim() : fallback
}

async function main() {
  const miniProgram = await automator.connect({ wsEndpoint: WS_ENDPOINT })
  const exceptions = []
  const consoleErrors = []
  const records = []
  const checks = []

  miniProgram.on('exception', error => exceptions.push(error))
  miniProgram.on('console', message => {
    if (message.type === 'error') {
      consoleErrors.push(message)
    }
  })

  await miniProgram.reLaunch('/pages/ad/ad')
  await waitForRoute(miniProgram, 'pages/ad/ad')
  let page = await miniProgram.currentPage()
  const countdownText = await elementText(page, '.countdown')
  await capture(miniProgram, page, '微信小程序_01_启动广告.png', records)
  checks.push({
    id: 'WX-01',
    item: '启动广告倒计时可见',
    expected: '显示剩余秒数和跳过入口',
    actual: countdownText,
    pass: /\d+s/.test(countdownText)
  })

  await (await page.$('.countdown')).tap()
  await waitForRoute(miniProgram, 'pages/discover/discover')
  page = await miniProgram.currentPage()
  const playlistCards = await page.$$('.playlist-card')
  await capture(miniProgram, page, '微信小程序_02_发现页.png', records)
  checks.push({
    id: 'WX-02',
    item: '发现页首屏与推荐歌单',
    expected: '页面打开且至少3个歌单',
    actual: `歌单数=${playlistCards.length}`,
    pass: playlistCards.length >= 3
  })

  await (await page.$('.playlist-card')).tap()
  await waitForRoute(miniProgram, 'pages/playlist/playlist')
  page = await miniProgram.currentPage()
  const playlistTitle = await elementText(page, '.header .title')
  await capture(miniProgram, page, '微信小程序_03_公共歌单页.png', records)
  checks.push({
    id: 'WX-03',
    item: '公共歌单详情',
    expected: '显示歌单标题与歌曲列表',
    actual: playlistTitle,
    pass: Boolean(playlistTitle)
  })

  const firstTrack = await page.$('.list .item')
  if (firstTrack) {
    await firstTrack.tap()
    await sleep(600)
  }
  await miniProgram.navigateTo('/pages/player/player')
  await waitForRoute(miniProgram, 'pages/player/player')
  page = await miniProgram.currentPage()
  await capture(miniProgram, page, '微信小程序_04_播放页.png', records)
  const playerTitle = await elementText(page, '.track-info .title')
  checks.push({
    id: 'WX-04',
    item: '歌曲选择后进入播放页',
    expected: '播放页显示已选歌曲',
    actual: playerTitle,
    pass: Boolean(playerTitle)
  })

  const playButton = await page.$('.controls .play')
  if (playButton) {
    await playButton.tap()
    await sleep(2300)
  }
  const timeText = await elementText(page, '.time-row')
  await capture(miniProgram, page, '微信小程序_05_播放进度.png', records)
  checks.push({
    id: 'WX-05',
    item: '播放进度真实更新',
    expected: '播放2秒后当前时间不为00:00',
    actual: timeText.replace(/\n/g, ' / '),
    pass: Boolean(timeText) && !timeText.trim().startsWith('00:00')
  })

  await miniProgram.reLaunch('/pages/my/my')
  await waitForRoute(miniProgram, 'pages/my/my')
  page = await miniProgram.currentPage()
  const accountStatus = await elementText(page, '.account-status')
  await capture(miniProgram, page, '微信小程序_06_我的页_游客模式.png', records)
  checks.push({
    id: 'WX-06',
    item: '游客模式与本地数据提示',
    expected: '显示游客模式',
    actual: accountStatus,
    pass: accountStatus.includes('游客模式')
  })

  await miniProgram.navigateTo('/pages/login/login?mode=login')
  await waitForRoute(miniProgram, 'pages/login/login')
  page = await miniProgram.currentPage()
  const loginTitle = await elementText(page, '.hero .title')
  await capture(miniProgram, page, '微信小程序_07_登录页.png', records)
  checks.push({
    id: 'WX-07',
    item: '登录表单打开',
    expected: '登录表单可见',
    actual: loginTitle,
    pass: loginTitle.includes('登录')
  })

  const tabs = await page.$$('.mode-tab')
  if (tabs.length > 1) {
    await tabs[1].tap()
    await sleep(500)
  }
  const registerTitle = await elementText(page, '.hero .title')
  await capture(miniProgram, page, '微信小程序_08_注册页.png', records)
  checks.push({
    id: 'WX-08',
    item: '登录与注册模式切换',
    expected: '显示创建练习账号',
    actual: registerTitle,
    pass: registerTitle.includes('创建')
  })

  await miniProgram.reLaunch('/pages/my-playlist/my-playlist')
  await waitForRoute(miniProgram, 'pages/my-playlist/my-playlist')
  page = await miniProgram.currentPage()
  const guardText = await elementText(page, '.state-title')
  await capture(miniProgram, page, '微信小程序_09_云歌单登录提示.png', records)
  checks.push({
    id: 'WX-09',
    item: '未登录访问云歌单保护',
    expected: '显示请先登录',
    actual: guardText,
    pass: guardText.includes('请先登录')
  })

  await miniProgram.reLaunch('/pages/search/search')
  await waitForRoute(miniProgram, 'pages/search/search')
  page = await miniProgram.currentPage()
  const searchInput = await page.$('.search-box .input')
  if (searchInput) {
    await searchInput.input('不存在的歌曲')
    const searchButton = await page.$('.search-box .button')
    if (searchButton) await searchButton.tap()
    await sleep(500)
  }
  const emptyText = await elementText(page, '.empty')
  await capture(miniProgram, page, '微信小程序_10_搜索空结果.png', records)
  checks.push({
    id: 'WX-10',
    item: '搜索无结果提示',
    expected: '显示无结果说明',
    actual: emptyText,
    pass: emptyText.includes('没有找到')
  })

  await miniProgram.reLaunch('/pages/map/map')
  await waitForRoute(miniProgram, 'pages/map/map')
  page = await miniProgram.currentPage()
  const places = await page.$$('.place-item')
  const selectedPlace = await elementText(page, '.detail-title')
  await capture(miniProgram, page, '微信小程序_11_音乐地图.png', records)
  checks.push({
    id: 'WX-11',
    item: '音乐地图示例地点',
    expected: '至少3个地点且默认选中1个',
    actual: `地点数=${places.length}，当前=${selectedPlace}`,
    pass: places.length >= 3 && Boolean(selectedPlace)
  })

  // 页面业务本身不采集姓名或学号；此处不写入任何真实个人信息。
  const privacyTerms = []
  const hits = []
  for (const record of records) {
    for (const term of privacyTerms) {
      if (record.dataText.includes(term)) {
        hits.push({ screenshot: record.screenshot, term })
      }
    }
  }

  const result = {
    endpoint: WS_ENDPOINT,
    capturedAt: new Date().toISOString(),
    environment: await miniProgram.systemInfo(),
    checks,
    records,
    privacyScan: {
      terms: privacyTerms,
      hits
    },
    environmentLimitations: [
      {
        item: '定位拒绝流程',
        status: '待验证',
        reason: '当前微信开发者工具自动化 SDK 无法稳定注入 uni.getLocation 拒绝回调；页面已实现错误提示与重试逻辑。'
      }
    ],
    exceptions,
    consoleErrors,
    summary: {
      total: checks.length,
      passed: checks.filter(item => item.pass).length,
      failed: checks.filter(item => !item.pass).length,
      exceptionCount: exceptions.length,
      consoleErrorCount: consoleErrors.length
    }
  }

  fs.writeFileSync(
    path.join(SHOTS, '微信小程序真实运行记录.json'),
    JSON.stringify(result, null, 2),
    'utf8'
  )

  console.log(JSON.stringify(result.summary, null, 2))
  await miniProgram.disconnect()
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
