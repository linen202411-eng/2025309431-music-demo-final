from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "验收截图"
FONT = r"C:\Windows\Fonts\msyh.ttc"
FONT_BOLD = r"C:\Windows\Fonts\msyhbd.ttc"


def font(size, bold=False):
    return ImageFont.truetype(FONT_BOLD if bold else FONT, size)


def rounded_box(draw, bounds, title, lines, fill, outline, title_color="#ffffff"):
    x1, y1, x2, y2 = bounds
    draw.rounded_rectangle(bounds, radius=22, fill=fill, outline=outline, width=3)
    draw.text((x1 + 20, y1 + 16), title, font=font(30, True), fill=title_color)
    y = y1 + 62
    for line in lines:
        draw.text((x1 + 20, y), line, font=font(21), fill="#d8deef")
        y += 33


def arrow(draw, start, end, color="#6f7ea8", width=4):
    draw.line([start, end], fill=color, width=width)
    x1, y1 = start
    x2, y2 = end
    dx, dy = x2 - x1, y2 - y1
    length = max((dx * dx + dy * dy) ** 0.5, 1)
    ux, uy = dx / length, dy / length
    px, py = -uy, ux
    tip = (x2, y2)
    left = (x2 - ux * 18 + px * 8, y2 - uy * 18 + py * 8)
    right = (x2 - ux * 18 - px * 8, y2 - uy * 18 - py * 8)
    draw.polygon([tip, left, right], fill=color)


def canvas(title):
    image = Image.new("RGB", (1600, 900), "#101426")
    draw = ImageDraw.Draw(image)
    draw.text((60, 42), title, font=font(42, True), fill="#ffffff")
    draw.text(
        (60, 100),
        "依据 music-demo-final v2.0.0 实际页面与公共模块绘制",
        font=font(22),
        fill="#8f9ab8",
    )
    return image, draw


def page_flow():
    image, draw = canvas("页面导航与数据关联")
    rounded_box(
        draw,
        (60, 190, 340, 350),
        "启动广告",
        ["8秒倒计时", "轮播与提前跳过", "reLaunch进入发现页"],
        "#1c2440",
        "#52669f",
    )
    rounded_box(
        draw,
        (420, 190, 760, 390),
        "发现音乐",
        ["轮播、推荐歌单", "最近播放", "搜索 / 音乐地图入口"],
        "#1c2440",
        "#ffbd79",
    )
    rounded_box(
        draw,
        (840, 150, 1170, 330),
        "公共歌单 / 我的歌单",
        ["业务id关联歌曲", "播放全部", "云端增删改查"],
        "#1c2440",
        "#52669f",
    )
    rounded_box(
        draw,
        (1240, 150, 1540, 330),
        "播放页",
        ["共享音频控制器", "进度拖动seek", "顺序 / 单曲循环"],
        "#223126",
        "#75c996",
        "#dff8e8",
    )
    rounded_box(
        draw,
        (840, 410, 1170, 600),
        "搜索",
        ["歌曲名或歌手名", "空结果提示", "稳定业务id"],
        "#1c2440",
        "#52669f",
    )
    rounded_box(
        draw,
        (1240, 410, 1540, 600),
        "音乐地图",
        ["数字markerId", "地点列表联动", "GCJ02定位"],
        "#1c2440",
        "#52669f",
    )
    rounded_box(
        draw,
        (420, 510, 760, 700),
        "我的音乐",
        ["游客 / 登录态", "收藏、历史、歌单", "本地缓存兜底"],
        "#1c2440",
        "#52669f",
    )
    rounded_box(
        draw,
        (60, 510, 340, 710),
        "登录与注册",
        ["练习账号", "会话令牌", "密码scrypt哈希"],
        "#2b1e2e",
        "#c780a7",
        "#ffe8f3",
    )
    rounded_box(
        draw,
        (420, 760, 1170, 860),
        "uniCloud music_service",
        ["身份校验 → ownerId隔离 → 收藏/历史/歌单数据"],
        "#192d35",
        "#5fb9c7",
        "#e1fbff",
    )

    arrow(draw, (340, 270), (420, 270))
    arrow(draw, (760, 270), (840, 240))
    arrow(draw, (760, 300), (840, 510))
    arrow(draw, (1170, 240), (1240, 240))
    arrow(draw, (1170, 510), (1240, 510))
    arrow(draw, (1170, 510), (1240, 270), "#6570a0")
    arrow(draw, (590, 390), (590, 510))
    arrow(draw, (420, 600), (340, 600), "#a4638a")
    arrow(draw, (590, 700), (590, 760), "#5fb9c7")
    arrow(draw, (200, 710), (200, 810))
    arrow(draw, (200, 810), (420, 810), "#a4638a")
    image.save(OUTPUT / "报告图_页面导航与数据关联.png")


def playback_flow():
    image, draw = canvas("共享播放、进度控制与云端同步")
    rounded_box(
        draw,
        (55, 180, 385, 370),
        "用户操作",
        ["播放 / 暂停", "上一首 / 下一首", "slider拖动与松手"],
        "#2b1e2e",
        "#c780a7",
        "#ffe8f3",
    )
    rounded_box(
        draw,
        (470, 150, 840, 410),
        "common/audio-bus.js",
        ["单一音频实例", "当前歌曲与播放模式", "预览值 / seeked确认"],
        "#223126",
        "#75c996",
        "#dff8e8",
    )
    rounded_box(
        draw,
        (925, 170, 1280, 390),
        "InnerAudioContext",
        ["真实媒体事件", "play / pause / timeupdate", "ended / error"],
        "#1c2440",
        "#52669f",
    )
    rounded_box(
        draw,
        (1370, 170, 1545, 390),
        "页面",
        ["底部播放栏", "完整播放页", "按钮与进度"],
        "#1c2440",
        "#ffbd79",
    )
    rounded_box(
        draw,
        (470, 510, 840, 710),
        "common/store.js",
        ["收藏 / 历史本地镜像", "仅保存歌曲id", "读取时过滤失效id"],
        "#192d35",
        "#5fb9c7",
        "#e1fbff",
    )
    rounded_box(
        draw,
        (925, 510, 1280, 710),
        "common/cloud.js",
        ["callFunction", "登录令牌", "loading / error返回"],
        "#192d35",
        "#5fb9c7",
        "#e1fbff",
    )
    rounded_box(
        draw,
        (470, 780, 1280, 860),
        "uniCloud music_service",
        ["验证token → 识别当前用户 → 按ownerId访问个人数据"],
        "#192d35",
        "#5fb9c7",
        "#e1fbff",
    )

    arrow(draw, (385, 250), (470, 250), "#a4638a")
    arrow(draw, (840, 250), (925, 250), "#75c996")
    arrow(draw, (1280, 250), (1370, 250))
    arrow(draw, (925, 330), (840, 330), "#75c996")
    arrow(draw, (840, 600), (925, 600), "#5fb9c7")
    arrow(draw, (1100, 710), (1100, 780), "#5fb9c7")
    arrow(draw, (620, 510), (620, 410), "#5fb9c7")
    rounded_box(
        draw,
        (60, 500, 385, 720),
        "生命周期与容错",
        ["页面隐藏暂停", "卸载销毁实例", "旧回调按requestId失效"],
        "#2b2a22",
        "#b7a86b",
        "#fff8d8",
    )
    arrow(draw, (385, 610), (470, 610), "#b7a86b")
    image.save(OUTPUT / "报告图_共享播放与云端数据流.png")


if __name__ == "__main__":
    OUTPUT.mkdir(parents=True, exist_ok=True)
    page_flow()
    playback_flow()
    print("报告图已生成")
