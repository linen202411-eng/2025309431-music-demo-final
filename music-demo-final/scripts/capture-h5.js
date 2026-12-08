const fs = require('fs')
const path = require('path')
const { chromium } = require('D:/移动应用开发/_devtools/node_modules/playwright')

const ROOT = path.resolve(__dirname, '..')
const SHOTS = path.join(ROOT, '验收截图')
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE_URL = process.env.MUSIC_FINAL_BASE_URL || 'http://127.0.0.1:8080'

fs.mkdirSync(SHOTS, { recursive: true })

async function waitForImages(page) {
  await page.evaluate(async () => {
    const images = Array.from(document.images)
    await Promise.all(images.map(image => {
      if (image.complete) return Promise.resolve()
      return new Promise(resolve => {
        image.addEventListener('load', resolve, { once: true })
        image.addEventListener('error', resolve, { once: true })
      })
    }))
  })
}

async function gotoRoute(page, route, selector) {
  await page.goto(BASE_URL + '/#' + route, {
    waitUntil: 'domcontentloaded',
    timeout: 30000
  })
  await page.waitForFunction(
    expected => location.hash.indexOf(expected) > -1,
    route,
    { timeout: 15000 }
  )
  if (selector) {
    await page.waitForSelector(selector, { timeout: 15000 })
  }
  await waitForImages(page)
  await page.waitForTimeout(500)
}

async function capture(page, name, records) {
  records.push({
    screenshot: name,
    route: await page.evaluate(() => location.hash),
    visibleText: await page.locator('body').innerText()
  })
  await page.screenshot({
    path: path.join(SHOTS, name),
    fullPage: false
  })
}

async function overflowInfo(page) {
  return page.evaluate(() => ({
    innerWidth: window.innerWidth,
    documentScrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
    horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1
  }))
}

async function main() {
  const browser = await chromium.launch({
    executablePath: EDGE,
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio']
  })
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: 'zh-CN',
    permissions: []
  })
  const page = await context.newPage()
  const consoleMessages = []
  const pageErrors = []
  const failedRequests = []
  const checks = []
  const records = []

  page.on('console', message => {
    consoleMessages.push({ type: message.type(), text: message.text() })
  })
  page.on('pageerror', error => pageErrors.push(error.message))
  page.on('requestfailed', request => {
    failedRequests.push({
      url: request.url(),
      error: request.failure() ? request.failure().errorText : 'unknown'
    })
  })

  await gotoRoute(page, '/pages/ad/ad', '.ad-page')
  await capture(page, '01_启动广告_H5_390.png', records)
  const countdown = (await page.locator('.countdown').innerText()).trim()
  await page.locator('.countdown').click()
  await page.waitForFunction(
    () => location.hash.indexOf('/pages/discover/discover') > -1,
    null,
    { timeout: 15000 }
  )
  await page.waitForSelector('.hero', { timeout: 15000 })
  await waitForImages(page)
  await page.waitForTimeout(500)

  await capture(page, '02_发现页_H5_390.png', records)
  const discoverOverflow = await overflowInfo(page)
  const playlistCards = await page.locator('.playlist-card').count()

  await page.locator('.playlist-card').first().click()
  await page.waitForSelector('.header', { timeout: 15000 })
  await waitForImages(page)
  await page.waitForTimeout(350)
  await capture(page, '03_公共歌单页_H5_390.png', records)
  const playlistTitle = (await page.locator('.header .title').innerText()).trim()

  await page.locator('.list .item').first().click()
  await page.locator('.mini-player .track-cell').click()
  await page.waitForSelector('.record-stage', { timeout: 15000 })
  await page.waitForTimeout(500)
  await capture(page, '04_播放页_H5_390.png', records)
  await page.locator('.controls .play').click()
  await page.waitForTimeout(2200)
  const playingTime = (await page.locator('.time-row').innerText()).trim()
  await capture(page, '05_播放进度_H5_390.png', records)

  await gotoRoute(page, '/pages/my/my', '.hero')
  await page.waitForTimeout(700)
  await capture(page, '06_我的页_游客模式_H5_390.png', records)
  const guestMode = (await page.locator('.account-status').innerText()).trim()

  await gotoRoute(page, '/pages/login/login?mode=login', '.form-card')
  await capture(page, '07_登录页_H5_390.png', records)
  const loginTitle = (await page.locator('.title').innerText()).trim()

  await gotoRoute(page, '/pages/my-playlist/my-playlist', '.state-card')
  await capture(page, '08_云歌单登录提示_H5_390.png', records)
  const playlistGuard = (await page.locator('.state-title').innerText()).trim()

  await gotoRoute(page, '/pages/search/search', '.search-box')
  await page.locator('.input input').fill('不存在的歌曲')
  await page.locator('.button').click()
  await page.waitForTimeout(350)
  await capture(page, '09_搜索空结果_H5_390.png', records)
  const emptySearch = (await page.locator('.empty').innerText()).trim()

  await gotoRoute(page, '/pages/map/map', '.music-map')
  await page.waitForTimeout(1200)
  await capture(page, '10_音乐地图_H5_390.png', records)
  const mapPlaces = await page.locator('.place-item').count()
  const mapOverflow = await overflowInfo(page)

  await page.setViewportSize({ width: 430, height: 932 })
  await gotoRoute(page, '/pages/discover/discover', '.hero')
  await capture(page, '11_发现页_H5_430.png', records)
  const discover430Overflow = await overflowInfo(page)
  await gotoRoute(page, '/pages/login/login?mode=register', '.form-card')
  await capture(page, '12_注册页_H5_430.png', records)
  const registerTitle = (await page.locator('.title').innerText()).trim()

  checks.push(
    { id: 'H5-01', item: '广告倒计时', actual: countdown, pass: /\d+s/.test(countdown) },
    { id: 'H5-02', item: '发现页歌单卡片', actual: playlistCards, pass: playlistCards >= 3 },
    { id: 'H5-03', item: '公共歌单跳转', actual: playlistTitle, pass: Boolean(playlistTitle) },
    { id: 'H5-04', item: '播放时间真实更新', actual: playingTime, pass: !playingTime.startsWith('00:00') },
    { id: 'H5-05', item: '游客模式提示', actual: guestMode, pass: guestMode.includes('游客模式') },
    { id: 'H5-06', item: '登录页表单', actual: loginTitle, pass: loginTitle.includes('登录') },
    { id: 'H5-07', item: '云歌单登录保护', actual: playlistGuard, pass: playlistGuard.includes('请先登录') },
    { id: 'H5-08', item: '搜索空结果', actual: emptySearch, pass: emptySearch.includes('没有找到') },
    { id: 'H5-09', item: '地图地点数量', actual: mapPlaces, pass: mapPlaces >= 3 },
    {
      id: 'H5-10',
      item: '注册页表单',
      actual: registerTitle,
      pass: registerTitle.includes('注册') || registerTitle.includes('创建练习账号')
    },
    { id: 'FIT-01', item: '390px发现页无横向溢出', actual: JSON.stringify(discoverOverflow), pass: !discoverOverflow.horizontalOverflow },
    { id: 'FIT-02', item: '390px地图页无横向溢出', actual: JSON.stringify(mapOverflow), pass: !mapOverflow.horizontalOverflow },
    { id: 'FIT-03', item: '430px发现页无横向溢出', actual: JSON.stringify(discover430Overflow), pass: !discover430Overflow.horizontalOverflow }
  )

  // 页面业务本身不采集姓名或学号；此处不写入任何真实个人信息。
  const privacyTerms = []
  const privacyHits = []
  for (const record of records) {
    for (const term of privacyTerms) {
      if (record.visibleText.includes(term)) {
        privacyHits.push({ screenshot: record.screenshot, term })
      }
    }
  }

  const result = {
    baseUrl: BASE_URL,
    capturedAt: new Date().toISOString(),
    viewports: ['390x844 @2x', '430x932 @2x'],
    checks,
    records,
    privacyScan: {
      terms: privacyTerms,
      hits: privacyHits
    },
    consoleMessages,
    pageErrors,
    failedRequests,
    summary: {
      total: checks.length,
      passed: checks.filter(item => item.pass).length,
      failed: checks.filter(item => !item.pass).length,
      pageErrorCount: pageErrors.length
    }
  }

  fs.writeFileSync(
    path.join(SHOTS, 'H5真实运行记录.json'),
    JSON.stringify(result, null, 2),
    'utf8'
  )
  console.log(JSON.stringify(result.summary, null, 2))
  if (pageErrors.length) {
    console.error('Page errors:', pageErrors)
  }
  await browser.close()
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
