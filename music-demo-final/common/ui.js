export function getCustomNavTop() {
  const systemInfo = uni.getSystemInfoSync()
  let top = (Number(systemInfo.statusBarHeight) || 0) + 12

  // #ifdef MP-WEIXIN
  try {
    const menuButton = uni.getMenuButtonBoundingClientRect()
    if (menuButton && menuButton.bottom) {
      top = Number(menuButton.bottom) + 8
    }
  } catch (error) {
    console.warn('[music-demo-final] 无法读取微信胶囊位置，使用状态栏高度回退。')
  }
  // #endif

  return top
}
