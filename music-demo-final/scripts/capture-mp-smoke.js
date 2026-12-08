const fs = require('fs')
const path = require('path')
const automator = require('D:/移动应用开发/_devtools/node_modules/miniprogram-automator')

const ROOT = path.resolve(__dirname, '..')
const SHOTS = path.join(ROOT, '验收截图')
const PROJECT = path.join(ROOT, 'unpackage', 'dist', 'dev', 'mp-weixin')

fs.mkdirSync(SHOTS, { recursive: true })

async function main() {
  const miniProgram = await automator.connect({
    wsEndpoint: 'ws://127.0.0.1:9431'
  })

  const errors = []
  miniProgram.on('exception', error => errors.push(error))
  miniProgram.on('console', message => {
    if (message.type === 'error') errors.push(message.args)
  })

  await miniProgram.reLaunch('/pages/ad/ad')
  await new Promise(resolve => setTimeout(resolve, 1200))
  const page = await miniProgram.currentPage()
  console.log('route=', page.path)
  console.log('system=', await miniProgram.systemInfo())
  await miniProgram.screenshot({
    path: path.join(SHOTS, '微信小程序_启动广告_烟测.png')
  })
  console.log('errors=', JSON.stringify(errors))
  await miniProgram.disconnect()
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
