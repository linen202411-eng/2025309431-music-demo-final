'use strict'

const fs = require('fs')
const path = require('path')
const { chromium } = require('D:/移动应用开发/_devtools/node_modules/playwright')

const ROOT = path.resolve(__dirname, '..')
const SHOTS = path.join(ROOT, '验收截图')
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE_URL = process.env.MUSIC_FINAL_BASE_URL || 'http://127.0.0.1:8080'

async function main() {
  const browser = await chromium.launch({
    executablePath: EDGE,
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio']
  })
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: 'zh-CN'
  })

  // 真实注入一次音源404，用于验证页面错误提示与重试入口。
  await context.route('**/static/audio/*.mp3', route => {
    route.fulfill({
      status: 404,
      contentType: 'text/plain',
      body: 'simulated audio resource missing for UI verification'
    })
  })

  const page = await context.newPage()
  const pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.message))

  await page.goto(BASE_URL + '/#/pages/playlist/playlist?id=pl-morning', {
    waitUntil: 'domcontentloaded',
    timeout: 30000
  })
  await page.waitForSelector('.list .item', { timeout: 15000 })
  await page.locator('.list .item').first().click()
  await page.locator('.mini-player .track-cell').click()
  await page.waitForSelector('.record-stage', { timeout: 15000 })
  await page.locator('.controls .play').click()
  await page.waitForSelector('.error-card', { timeout: 15000 })
  await page.waitForTimeout(500)

  const errorText = (await page.locator('.error-card').innerText()).trim()
  const retryVisible = await page.locator('.error-card .retry').isVisible()
  const screenshot = '13_音频错误提示_H5_390.png'
  await page.screenshot({
    path: path.join(SHOTS, screenshot),
    fullPage: false
  })

  const result = {
    capturedAt: new Date().toISOString(),
    baseUrl: BASE_URL,
    scenario: '通过浏览器请求拦截将本地MP3请求返回404，触发真实 audio 组件 error 事件',
    screenshot,
    actual: {
      errorText,
      retryVisible
    },
    expected: {
      errorMessageVisible: true,
      retryVisible: true
    },
    pass: errorText.includes('音频播放失败') && retryVisible,
    expectedBrowserErrors: pageErrors,
    note: '浏览器会记录一条媒体加载错误，这是本用例主动注入404后的预期结果；应用已转换为页面错误卡片。'
  }

  fs.writeFileSync(
    path.join(SHOTS, 'H5音频错误运行记录.json'),
    JSON.stringify(result, null, 2),
    'utf8'
  )
  console.log(JSON.stringify(result, null, 2))
  await browser.close()

  if (!result.pass) {
    process.exitCode = 1
  }
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
