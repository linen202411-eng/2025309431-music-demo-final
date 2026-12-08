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
  await page.waitForSelector('.controls .play', { timeout: 15000 })

  await page.locator('.controls .play').click()
  await page.waitForTimeout(1300)
  await page.locator('.controls .play').click()
  await page.waitForTimeout(300)
  const buttonBeforeDrag = (await page.locator('.controls .play').innerText()).trim()

  const slider = page.locator('.progress-slider .uni-slider-tap-area')
  const box = await slider.boundingBox()
  if (!box) {
    throw new Error('未找到进度条可操作区域')
  }
  const startX = box.x + box.width * 0.12
  const endX = box.x + box.width * 0.62
  const y = box.y + box.height / 2
  await page.mouse.move(startX, y)
  await page.mouse.down()
  await page.mouse.move(endX, y, { steps: 8 })
  await page.mouse.up()
  await page.waitForTimeout(1200)

  const timeText = (await page.locator('.time-row').innerText()).trim()
  const buttonAfterDrag = (await page.locator('.controls .play').innerText()).trim()
  const screenshot = '14_暂停拖动进度_H5_390.png'
  await page.screenshot({
    path: path.join(SHOTS, screenshot),
    fullPage: false
  })

  const result = {
    capturedAt: new Date().toISOString(),
    scenario: '播放约1秒后暂停，再拖动进度条至约62%，等待seeked后读取页面状态',
    buttonBeforeDrag,
    buttonAfterDrag,
    timeText,
    screenshot,
    expected: {
      remainsPaused: true,
      progressChanged: true
    },
    pass: buttonBeforeDrag.includes('播放') &&
      buttonAfterDrag.includes('播放') &&
      !timeText.startsWith('00:00'),
    pageErrors
  }
  fs.writeFileSync(
    path.join(SHOTS, 'H5进度拖动运行记录.json'),
    JSON.stringify(result, null, 2),
    'utf8'
  )
  console.log(JSON.stringify(result, null, 2))
  await browser.close()

  if (!result.pass || pageErrors.length) {
    process.exitCode = 1
  }
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
