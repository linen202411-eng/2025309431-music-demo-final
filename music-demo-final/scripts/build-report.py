# -*- coding: utf-8 -*-
from __future__ import annotations

import json
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor
from PIL import Image


ROOT = Path(r"D:\移动应用开发\MusicCloudFinal\music-demo-final")
TEMPLATE = Path(r"D:\移动应用开发\移动应用开发期末项目报告模板.docx")
OUTPUT_DIR = Path(r"D:\移动应用开发\MusicCloudFinal")
OUTPUT = OUTPUT_DIR / "2025309431_王修杰_移动应用开发期末项目报告.docx"
SHOTS = ROOT / "验收截图"

USER_NAME = "王修杰"
USER_ID = "2025309431"
CLASS_NAME = "软件工程专本25-4班"
REPORT_DATE = "2026年12月3日"


def set_cell_shading(cell, fill: str):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)
    shd.set(qn("w:val"), "clear")


def set_cell_margins(cell, top=90, start=100, bottom=90, end=100):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for margin, value in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn("w:" + margin))
        if node is None:
            node = OxmlElement("w:" + margin)
            tc_mar.append(node)
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement("w:tblHeader")
    tbl_header.set(qn("w:val"), "true")
    tr_pr.append(tbl_header)


def set_table_borders(table, color="D9D9D9", size="4"):
    tbl_pr = table._tbl.tblPr
    borders = tbl_pr.first_child_found_in("w:tblBorders")
    if borders is None:
        borders = OxmlElement("w:tblBorders")
        tbl_pr.append(borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        tag = "w:" + edge
        node = borders.find(qn(tag))
        if node is None:
            node = OxmlElement(tag)
            borders.append(node)
        node.set(qn("w:val"), "single")
        node.set(qn("w:sz"), size)
        node.set(qn("w:space"), "0")
        node.set(qn("w:color"), color)


def set_run_font(run, size=10.5, bold=None, color=None, font_name="Microsoft YaHei"):
    run.font.name = font_name
    run._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), font_name)
    run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if color:
        run.font.color.rgb = RGBColor.from_string(color)


def clear_cell(cell):
    cell.text = ""
    return cell.paragraphs[0]


def set_cell_text(cell, text, bold=False, size=9.5, align=None, color=None):
    paragraph = clear_cell(cell)
    paragraph.paragraph_format.space_before = Pt(0)
    paragraph.paragraph_format.space_after = Pt(0)
    paragraph.paragraph_format.line_spacing = 1.18
    if align is not None:
        paragraph.alignment = align
    run = paragraph.add_run(str(text))
    set_run_font(run, size=size, bold=bold, color=color)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    set_cell_margins(cell)


def style_table(table, header=True):
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True
    set_table_borders(table)
    for row_index, row in enumerate(table.rows):
        for cell in row.cells:
            set_cell_margins(cell)
            if row_index == 0 and header:
                set_cell_shading(cell, "34405F")
                for paragraph in cell.paragraphs:
                    for run in paragraph.runs:
                        set_run_font(run, size=9.5, bold=True, color="FFFFFF")
            elif row_index % 2 == 0:
                set_cell_shading(cell, "F5F7FA")
        if row_index == 0 and header:
            set_repeat_table_header(row)


def set_paragraph_text(paragraph, text, bold=False, size=10.5, color=None, align=WD_ALIGN_PARAGRAPH.JUSTIFY):
    for child in list(paragraph._p):
        if child.tag != qn("w:pPr"):
            paragraph._p.remove(child)
    p_pr = paragraph._p.get_or_add_pPr()
    for shd in p_pr.findall(qn("w:shd")):
        p_pr.remove(shd)
    paragraph.paragraph_format.space_before = Pt(0)
    paragraph.paragraph_format.space_after = Pt(6)
    paragraph.paragraph_format.line_spacing = 1.35
    paragraph.alignment = align
    run = paragraph.add_run(str(text))
    set_run_font(run, size=size, bold=bold, color=color)
    return paragraph


def delete_paragraph(paragraph):
    element = paragraph._element
    parent = element.getparent()
    if parent is not None:
        parent.remove(element)


def add_paragraph_after(anchor_element, text="", style=None, size=10.5, bold=False,
                        align=WD_ALIGN_PARAGRAPH.JUSTIFY, color=None, space_after=6):
    paragraph = doc.add_paragraph(style=style)
    anchor_element.addnext(paragraph._p)
    paragraph.paragraph_format.space_before = Pt(0)
    paragraph.paragraph_format.space_after = Pt(space_after)
    paragraph.paragraph_format.line_spacing = 1.35
    paragraph.alignment = align
    if text:
        run = paragraph.add_run(text)
        set_run_font(run, size=size, bold=bold, color=color)
    return paragraph._p


def add_code_block_after(anchor_element, title, code):
    anchor_element = add_paragraph_after(
        anchor_element,
        title,
        size=9.5,
        bold=True,
        align=WD_ALIGN_PARAGRAPH.LEFT,
        color="34405F",
        space_after=3,
    )
    table = doc.add_table(rows=1, cols=1)
    anchor_element.addnext(table._tbl)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table, color="E1E5EC", size="3")
    cell = table.cell(0, 0)
    set_cell_shading(cell, "F6F8FA")
    paragraph = clear_cell(cell)
    paragraph.paragraph_format.space_before = Pt(0)
    paragraph.paragraph_format.space_after = Pt(0)
    paragraph.paragraph_format.line_spacing = 1.05
    run = paragraph.add_run(code)
    set_run_font(run, size=8.2, font_name="Consolas")
    set_cell_margins(cell, top=110, start=130, bottom=110, end=130)
    return table._tbl


def add_image_after(anchor_element, image_path, width_inches=5.9, caption=None):
    paragraph = doc.add_paragraph()
    anchor_element.addnext(paragraph._p)
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.paragraph_format.space_before = Pt(4)
    paragraph.paragraph_format.space_after = Pt(2)
    run = paragraph.add_run()
    run.add_picture(str(image_path), width=Inches(width_inches))
    anchor_element = paragraph._p
    if caption:
        anchor_element = add_paragraph_after(
            anchor_element,
            caption,
            size=8.5,
            align=WD_ALIGN_PARAGRAPH.CENTER,
            color="666666",
            space_after=8,
        )
    return anchor_element


def add_screenshot_gallery_after(anchor_element, images, columns=3, image_width=1.55):
    rows = (len(images) + columns - 1) // columns
    table = doc.add_table(rows=rows, cols=columns)
    anchor_element.addnext(table._tbl)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_table_borders(table, color="FFFFFF", size="1")
    for row in table.rows:
        for cell in row.cells:
            cell.width = Cm(6.3)
            set_cell_margins(cell, top=45, start=45, bottom=55, end=45)
            set_cell_shading(cell, "FFFFFF")
    for index, (image_path, caption) in enumerate(images):
        cell = table.cell(index // columns, index % columns)
        paragraph = clear_cell(cell)
        paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        paragraph.paragraph_format.space_after = Pt(2)
        run = paragraph.add_run()
        run.add_picture(str(image_path), width=Inches(image_width))
        caption_p = cell.add_paragraph()
        caption_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        caption_p.paragraph_format.space_before = Pt(0)
        caption_p.paragraph_format.space_after = Pt(0)
        caption_run = caption_p.add_run(caption)
        set_run_font(caption_run, size=7.5, color="555555")
    blank_cells = rows * columns - len(images)
    for index in range(blank_cells):
        cell_index = len(images) + index
        table.cell(cell_index // columns, cell_index % columns).text = ""
    return table._tbl


def append_table(doc_obj, rows, widths=None):
    table = doc_obj.add_table(rows=len(rows), cols=len(rows[0]))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True
    set_table_borders(table)
    for row_index, values in enumerate(rows):
        for col_index, value in enumerate(values):
            set_cell_text(
                table.cell(row_index, col_index),
                value,
                bold=row_index == 0,
                size=8.2 if len(rows) > 18 else 8.6,
                color="FFFFFF" if row_index == 0 else None,
            )
            if row_index == 0:
                set_cell_shading(table.cell(row_index, col_index), "34405F")
            elif row_index % 2 == 0:
                set_cell_shading(table.cell(row_index, col_index), "F5F7FA")
        if row_index == 0:
            set_repeat_table_header(table.rows[row_index])
    if widths:
        for row in table.rows:
            for index, width in enumerate(widths):
                row.cells[index].width = Cm(width)
    return table


def expand_table(table, total_rows):
    while len(table.rows) < total_rows:
        table.add_row()


def fill_table(table, rows, header_size=9.0, body_size=8.8):
    expand_table(table, len(rows))
    for row_index, values in enumerate(rows):
        for col_index, value in enumerate(values):
            set_cell_text(
                table.cell(row_index, col_index),
                value,
                bold=row_index == 0,
                size=header_size if row_index == 0 else body_size,
                color="FFFFFF" if row_index == 0 else None,
            )
        if row_index == 0:
            for cell in table.rows[row_index].cells:
                set_cell_shading(cell, "34405F")
            set_repeat_table_header(table.rows[0])
        elif row_index % 2 == 0:
            for cell in table.rows[row_index].cells:
                set_cell_shading(cell, "F5F7FA")
    style_table(table, header=False)


def add_page_number_field(paragraph):
    for child in list(paragraph._p):
        if child.tag != qn("w:pPr"):
            paragraph._p.remove(child)
    run = paragraph.add_run("阳光学院移动应用开发期末项目报告  第 ")
    set_run_font(run, size=8.5, color="777777")
    fld_char_begin = OxmlElement("w:fldChar")
    fld_char_begin.set(qn("w:fldCharType"), "begin")
    instr_text = OxmlElement("w:instrText")
    instr_text.set(qn("xml:space"), "preserve")
    instr_text.text = "PAGE"
    fld_char_end = OxmlElement("w:fldChar")
    fld_char_end.set(qn("w:fldCharType"), "end")
    run._r.append(fld_char_begin)
    run._r.append(instr_text)
    run._r.append(fld_char_end)
    end_run = paragraph.add_run(" 页")
    set_run_font(end_run, size=8.5, color="777777")


doc = Document(str(TEMPLATE))
paragraphs = list(doc.paragraphs)
tables = list(doc.tables)

# 删除模板填写说明和提交前应移除的“代码及文档规范”占位章节。
delete_indices = set(range(9, 14)) | set(range(82, 90))
for index in sorted(delete_indices, reverse=True):
    if index < len(paragraphs):
        delete_paragraph(paragraphs[index])

# 封面。
fill_table(tables[0], [
    ["项目名称", "云音乐 App：共享播放、音乐地图与云端数据", "项目版本", "music-demo-final v2.0.0"],
    ["专业班级", CLASS_NAME, "学生姓名", USER_NAME],
    ["学号", USER_ID, "任课教师", "蒋廷锋"],
    ["目标运行端", "H5、微信开发者工具", "后端/云端方案", "uniCloud 阿里云（云函数与数据库Schema）"],
    ["演示方式", "GitHub代码仓库", "完成日期", REPORT_DATE],
], header_size=9.5, body_size=9.5)

# A1-A4正文。
set_paragraph_text(
    paragraphs[15],
    "本报告依据课程期末非试卷考核方案、实践项目3任务书及课堂提供的“实践06 静态资源”编写。项目在 music-demo-5 启动广告与播放器的基础上扩展为 music-demo-final，并保留 music-demo-6 的多页面导航、共享播放、音乐地图与本地缓存能力。"
)
set_paragraph_text(
    paragraphs[18],
    "应用面向校园音乐试听场景，使用者可先浏览启动广告，进入发现页后选择推荐歌单、搜索歌曲或查看音乐地图；登录练习账号后，收藏、播放历史和自建歌单可通过 uniCloud 云函数同步。项目目标端为 H5 与微信开发者工具，技术栈为 uni-app Vue 2。约束包括：全部歌曲、图片和地图点位使用本地或课堂素材；提交版本不填写真实 AppID、地图 Key、账号、密码、证书或云密钥；当前环境未绑定 uniCloud 服务空间，因此云端业务逻辑采用本地内存仓储完成测试，线上联调标记为待验证。"
)
set_paragraph_text(
    paragraphs[21],
    "页面按职责拆分为广告页、发现页、公共/我的歌单页、搜索页、我的音乐页、播放页、音乐地图页、登录页和个人歌单编辑页。页面路径统一在 pages.json 注册，页面跳转使用 navigateTo、reLaunch 与 navigateBack；主要列表采用 Flex 布局，尺寸使用 rpx 和 safe-area 适配不同窗口宽度。共享播放栏通过组件复用，不在各页面复制音频逻辑。"
)
set_paragraph_text(
    paragraphs[24],
    "核心流程为：启动广告倒计时结束或点击跳过后以 uni.reLaunch 进入发现页；发现页可进入公共歌单、搜索或音乐地图；歌单页选择歌曲后由 audio-bus 维护当前歌曲并打开播放页；我的音乐页在游客状态下读取本地缓存，登录后通过云函数读取云端数据。加载中、空结果、登录保护、音源错误和定位失败均保留可恢复路径。"
)
set_paragraph_text(
    paragraphs[27],
    "模块按“页面展示、共享状态、业务数据、云端访问”四层划分：页面只负责交互与展示；common/audio-bus.js 统一管理音频实例；common/store.js 统一管理收藏、最近播放和登录态镜像；common/cloud.js 只封装云函数调用；uniCloud-aliyun/music_service 负责身份校验、参数校验、ownerId 归属检查和数据读写。"
)
set_paragraph_text(
    paragraphs[29],
    "按本项目实际实现列出核心功能、关键技术点、代码位置和运行证据，覆盖正常操作、边界输入与异常恢复。"
)

# 交互与数据流图。
before = paragraphs[24]._p
before = add_image_after(
    before,
    SHOTS / "报告图_页面导航与数据关联.png",
    width_inches=5.9,
    caption="图A-1 页面导航与数据关联（依据实际 pages.json 与公共模块绘制）",
)
before = add_image_after(
    before,
    SHOTS / "报告图_共享播放与云端数据流.png",
    width_inches=5.9,
    caption="图A-2 共享播放、进度控制与云端同步数据流",
)

# B1 环境。
fill_table(tables[3], [
    ["项目", "实际使用情况", "选择理由或适用限制"],
    ["开发工具与框架", "HBuilderX 5.25.2026082902-alpha；uni-app Vue 2；manifest versionName 2.0.0/versionCode 200", "沿用课程工程与 Vue2 语法，便于对比 H5 与微信小程序。"],
    ["后端与数据服务", "uniCloud 阿里云云函数 music_service；user/session/favorite/play_history/playlist 集合及 Schema/索引", "由云函数统一鉴权并隔离 ownerId；当前未绑定正式服务空间。"],
    ["运行环境", "Windows；Microsoft Edge H5 390×844 与 430×932；微信开发者工具 2.02.0，模拟器 iOS 390×844，游客 AppID", "双端自动化截图；微信端仅为开发者工具本地验证，不写成真机或正式发布结果。"],
], header_size=9.2, body_size=9.0)

# B2 功能清单。
fill_table(tables[4], [
    ["功能编号与名称", "需求与实现知识点", "代码／配置位置", "运行证据与用例"],
    ["F01 启动广告", "swiper、倒计时、跳转与计时器清理", "pages/ad/ad.vue", "H5-01、WX-01"],
    ["F02 共享播放", "全局状态、InnerAudioContext、页面切换续播", "common/audio-bus.js；components/mini-player.vue", "H5-04、WX-04/05"],
    ["F03 进度拖动", "changing预览、change提交seek、seeked确认", "pages/player/player.vue；common/audio-bus.js", "H5进度拖动1/1"],
    ["F04 收藏与历史", "本地缓存、稳定歌曲id、云端增删查", "common/store.js；music_service", "H5-05、WX-06、CF-07～10"],
    ["F05 搜索", "歌曲名/歌手名、空结果提示", "pages/search/search.vue", "H5-08、WX-10"],
    ["F06 音乐地图", "markerId关联、includePoints、GCJ02、按需定位", "pages/map/map.vue", "H5-09、WX-11；定位拒绝待验证"],
    ["F07 登录注册", "表单校验、会话令牌、scrypt密码哈希", "pages/login/login.vue；auth.js", "H5-06/10、WX-07/08、CF-01～06"],
    ["F08 云歌单", "ownerId隔离、Schema校验、requestId防重复", "pages/my-playlist/my-playlist.vue；music.js", "H5-07、WX-09、CF-11～19"],
    ["F09 异常处理", "音源错误、登录保护、定位失败与重试", "audio-bus.js、map.vue、状态卡片页面", "H5音频错误1/1"],
    ["F10 跨端适配", "rpx、Flex、safe-area、自定义导航胶囊避让", "pages/*/*.vue；common/ui.js", "H5-390/430、微信模拟器"],
], header_size=9.0, body_size=8.7)

# B3 核心模块说明。
set_paragraph_text(
    paragraphs[32],
    "模块／功能编号：F01、F02、F03、F06、F08　个人承担部分：页面结构、交互逻辑、云函数服务、测试脚本与报告整理　大语言模型（LLM）辅助部分：结构草稿、代码审查建议、测试脚本草稿与报告文字润色"
)
set_paragraph_text(
    paragraphs[33],
    "以下选取广告跳转、共享播放、进度拖动、地图关联和云端权限五个关键点说明输入、处理步骤、输出与异常处理。代码均为本项目提交版本中的实际片段。"
)
set_paragraph_text(
    paragraphs[34],
    "广告页使用数组与 v-for 渲染3张广告，8秒倒计时由一个截止时间和定时器计算；跳转前用 isLeaving 防止重复进入，并在 onHide/onUnload 清理计时器。共享播放部分把音频实例、当前歌曲、播放状态、进度与播放模式集中在 audio-bus，底部播放栏与完整播放页只订阅状态，因此跨页后仍继续播放。"
)

b3_anchor = paragraphs[34]._p
b3_anchor = add_code_block_after(
    b3_anchor,
    "代码B-1 广告页防重复跳转与计时器清理（pages/ad/ad.vue）",
    """leaveForDiscover() {
  if (this.isLeaving) return
  this.isLeaving = true
  this.clearTimer()
  uni.reLaunch({ url: '/pages/discover/discover' })
}
onHide() { this.clearTimer() }
onUnload() { this.clearTimer() }"""
)
b3_anchor = add_code_block_after(
    b3_anchor,
    "代码B-2 进度拖动区分预览、提交与确认（common/audio-bus.js）",
    """onSliderChanging(value) {
  this.state.isSeeking = true
  this.state.seekPreviewTime = value
  this.emit('seek-preview')
}
onSliderChange(value) {
  const context = this.audioContext
  context.seek(Number(value))
  // 等待 seeked；超时才在 finishSeek 中结束预览
}"""
)
b3_anchor = add_code_block_after(
    b3_anchor,
    "代码B-3 地图标记、地点与歌单关联（pages/map/map.vue）",
    """onMarkerTap(event) {
  const place = this.places.find(
    item => item.markerId === event.detail.markerId
  )
  if (place) this.selectPlace(place)
},
openPlaylist(id) {
  uni.navigateTo({
    url: '/pages/playlist/playlist?id=' + id
  })
}"""
)
b3_anchor = add_code_block_after(
    b3_anchor,
    "代码B-4 云函数动作分发与统一错误返回（music_service/service.js）",
    """case 'favorite/add':
  return success(
    await musicService.favoriteAdd(request.token, request)
  )
case 'playlist/create':
  return success(
    await musicService.playlistCreate(request.token, request)
  )
// BackendError 转换为稳定错误码，不向客户端泄露内部异常"""
)
set_paragraph_text(
    paragraphs[35],
    "下列截图由 Playwright 驱动 Edge 与微信小程序自动化 SDK 在真实运行页面中采集；截图均为当前提交版本，不含姓名、学号、真实账号、AppID、密钥或定位坐标。"
)

# 运行截图总览。图片顺序与测试记录一致。
h5_images = [
    ("01_启动广告_H5_390.png", "图B-1 启动广告，390px H5"),
    ("02_发现页_H5_390.png", "图B-2 发现页，390px H5"),
    ("03_公共歌单页_H5_390.png", "图B-3 公共歌单，H5"),
    ("04_播放页_H5_390.png", "图B-4 播放页初始状态，H5"),
    ("05_播放进度_H5_390.png", "图B-5 播放进度真实更新，H5"),
    ("14_暂停拖动进度_H5_390.png", "图B-6 暂停后拖动进度仍保持暂停，H5"),
    ("06_我的页_游客模式_H5_390.png", "图B-7 我的音乐游客模式，H5"),
    ("07_登录页_H5_390.png", "图B-8 登录练习账号，H5"),
    ("08_云歌单登录提示_H5_390.png", "图B-9 云歌单登录保护，H5"),
    ("09_搜索空结果_H5_390.png", "图B-10 搜索空结果，H5"),
    ("10_音乐地图_H5_390.png", "图B-11 音乐地图与地点联动，H5"),
    ("13_音频错误提示_H5_390.png", "图B-12 音源404后的错误提示与重试，H5"),
    ("11_发现页_H5_430.png", "图B-13 430px发现页适配，H5"),
    ("12_注册页_H5_430.png", "图B-14 430px注册页适配，H5"),
]
set_paragraph_text(
    paragraphs[35],
    "图B-1至图B-14为H5端真实页面截图。音源错误截图通过浏览器请求拦截将MP3请求实际返回404后采集，属于受控异常验证，不是伪造页面状态。",
)
shot_anchor = paragraphs[35]._p
shot_anchor = add_screenshot_gallery_after(
    shot_anchor,
    [(SHOTS / name, caption) for name, caption in h5_images[:6]],
)
shot_anchor = add_screenshot_gallery_after(
    shot_anchor,
    [(SHOTS / name, caption) for name, caption in h5_images[6:12]],
)
shot_anchor = add_screenshot_gallery_after(
    shot_anchor,
    [(SHOTS / name, caption) for name, caption in h5_images[12:]],
)

wx_images = [
    ("微信小程序_01_启动广告.png", "图B-15 启动广告，微信开发者工具"),
    ("微信小程序_02_发现页.png", "图B-16 发现页，微信开发者工具"),
    ("微信小程序_03_公共歌单页.png", "图B-17 公共歌单，微信开发者工具"),
    ("微信小程序_04_播放页.png", "图B-18 播放页，微信开发者工具"),
    ("微信小程序_05_播放进度.png", "图B-19 播放进度真实更新，微信开发者工具"),
    ("微信小程序_06_我的页_游客模式.png", "图B-20 游客模式，微信开发者工具"),
    ("微信小程序_07_登录页.png", "图B-21 登录页，微信开发者工具"),
    ("微信小程序_08_注册页.png", "图B-22 注册页，微信开发者工具"),
    ("微信小程序_09_云歌单登录提示.png", "图B-23 云歌单登录保护，微信开发者工具"),
    ("微信小程序_10_搜索空结果.png", "图B-24 搜索空结果，微信开发者工具"),
    ("微信小程序_11_音乐地图.png", "图B-25 地图地点联动，微信开发者工具"),
]
shot_anchor = add_screenshot_gallery_after(
    shot_anchor,
    [(SHOTS / name, caption) for name, caption in wx_images[:6]],
)
shot_anchor = add_screenshot_gallery_after(
    shot_anchor,
    [(SHOTS / name, caption) for name, caption in wx_images[6:]],
)

set_paragraph_text(
    paragraphs[37],
    "H5动态页面与WEB框架代码：music-demo-final/pages、common、components；运行证据见验收截图/H5真实运行记录.json、H5进度拖动运行记录.json、H5音频错误运行记录.json及图B-1至图B-14。\n"
    "移动终端应用：提交工程可在HBuilderX导入；本轮实际验证目标端为H5与微信开发者工具，未声明真机结果。\n"
    "移动终端小程序：微信开发者工具 2.02.0，游客 AppID，模拟器 iOS 390×844；运行证据见微信小程序真实运行记录.json及图B-15至图B-25。"
)

# A1/A2/A3/A4表。
fill_table(tables[1], [
    ["需求编号", "用户与场景", "需求和约束", "可检验的验收条件"],
    ["R01", "首次进入的访客", "启动广告轮播、8秒倒计时、跳过并进入发现页", "TC01/TC02；H5与微信均可进入发现页"],
    ["R02", "跨页浏览的听歌用户", "发现、歌单、播放、我的、搜索、地图页面导航", "TC03～TC06；路由与返回正常"],
    ["R03", "需要控制播放的用户", "共享播放状态、进度拖动、顺序/单曲循环", "TC07～TC09；真实媒体事件更新"],
    ["R04", "重新打开应用的游客", "收藏和最近播放本地保存且不自动播放", "TC15/TC16；无效歌曲ID被过滤"],
    ["R05", "查歌用户", "按歌曲名或歌手名搜索并显示空结果", "TC11/TC12；无结果提示清晰"],
    ["R06", "查看音乐地图的用户", "至少3个地点、markerId关联歌单、按需定位", "TC13/TC14；拒绝定位仍可选地点"],
    ["R07", "登录练习账号的用户", "注册登录、云端收藏历史、歌单ownerId隔离", "TC17/TC18；双账号不可互访"],
    ["R08", "H5与微信用户", "390/430宽度无溢出、异常提示与恢复路径", "TC10、TC15、TC16；真实截图与日志"],
], header_size=9.0, body_size=8.5)

fill_table(tables[2], [
    ["需求编号", "模块职责与关键流程", "数据及接口关系", "设计与实现位置"],
    ["R01/R02", "广告定时与页面导航", "广告数组→倒计时→reLaunch/页面栈", "pages/ad/ad.vue；pages.json"],
    ["R02/R03", "共享播放与进度控制", "audio-bus状态→InnerAudioContext事件→播放页/播放栏", "common/audio-bus.js；pages/player/player.vue"],
    ["R04", "收藏、历史和本地缓存", "稳定歌曲id→本地镜像→登录后云同步", "common/store.js；common/storage.js"],
    ["R05", "搜索与空结果", "关键词→标题/歌手过滤→结果或空提示", "pages/search/search.vue；common/data.js"],
    ["R06", "音乐地图与定位", "markerId→地点对象→playlistId→歌单", "pages/map/map.vue；common/data.js"],
    ["R07", "云端身份、收藏、历史和歌单", "token→session→user._id→ownerId过滤", "uniCloud-aliyun/music_service/*.js"],
    ["R08", "跨端适配、异常提示与测试", "rpx/Flex/safe-area；错误卡片；自动化脚本", "pages/*；common/ui.js；scripts/*"],
], header_size=9.0, body_size=8.7)

# D1/D2测试表。
set_paragraph_text(
    paragraphs[42],
    "采用正常、边界和异常三类用例：正常用例覆盖广告跳转、歌单播放、搜索、地图与云歌单；边界用例检查空关键词、空歌单、重复收藏、重复requestId和无横向溢出；异常用例检查未登录保护、错误密码、无效歌曲、音源404与定位受限。H5与微信小程序使用同一提交版本和同一核心流程。"
)
set_paragraph_text(
    paragraphs[43],
    "关键单条用例记录（完整记录见下表与JSON运行记录）"
)
fill_table(tables[5], [
    ["记录项", "填写内容"],
    ["编号及关联", "TC09；R03；F03；正常/边界"],
    ["前置条件与输入", "H5 390×844；公共歌单歌曲Small Steps；播放约1秒后暂停；拖动进度从12%至62%"],
    ["操作步骤与预期", "进入播放页→播放→暂停→拖动进度条→松手等待seeked；预期进度更新且按钮仍为“播放”"],
    ["实际结果与证据", "00:07/00:12，按钮仍为“播放”；图B-6；H5进度拖动运行记录.json；2026-12-03"],
    ["结论与复测", "通过；未观察到自动恢复播放"],
], header_size=9.0, body_size=8.8)

fill_table(tables[6], [
    ["用例编号", "正常／边界／异常", "实际结果简述", "通过／未通过", "详细记录位置"],
    ["TC01", "H5正常", "广告显示8s跳过并进入发现页", "通过", "H5-01/02"],
    ["TC02", "微信正常", "广告显示倒计时并进入发现页", "通过", "WX-01/02"],
    ["TC03", "H5正常", "3个推荐歌单、公共歌单详情可打开", "通过", "H5-02/03"],
    ["TC04", "微信正常", "3个歌单、Small Steps进入播放页", "通过", "WX-02～04"],
    ["TC05", "H5正常", "播放时间由00:00更新到00:01", "通过", "H5-04/05"],
    ["TC06", "微信正常", "播放2秒后显示00:02/00:12", "通过", "WX-05"],
    ["TC07", "H5边界", "暂停后拖动到00:07且保持暂停", "通过", "H5进度拖动记录"],
    ["TC08", "H5异常", "MP3返回404后显示错误卡片和重试", "通过", "H5音频错误记录"],
    ["TC09", "H5异常", "未登录访问云歌单显示“请先登录”", "通过", "H5-07"],
    ["TC10", "H5边界", "不存在歌曲显示空结果提示", "通过", "H5-08"],
    ["TC11", "微信边界", "不存在歌曲显示空结果提示", "通过", "WX-10"],
    ["TC12", "H5正常", "地图显示3个地点和当前地点详情", "通过", "H5-09"],
    ["TC13", "微信正常", "地图显示3个地点，默认选中1个", "通过", "WX-11"],
    ["TC14", "H5边界", "390px发现/地图、430px发现无横向溢出", "通过", "FIT-01～03"],
    ["TC15", "微信正常", "游客、登录、注册、云歌单保护正常", "通过", "WX-06～09"],
    ["TC16", "云函数本地", "认证、收藏、历史、歌单CRUD与隔离", "通过", "CF-01～19"],
    ["TC17", "云函数边界", "重复requestId返回原记录", "通过", "CF-12"],
    ["TC18", "云函数权限", "账号B无法读取/修改账号A歌单", "通过", "CF-17/18"],
], header_size=8.8, body_size=8.5)

set_paragraph_text(
    paragraphs[46],
    "测试工具及使用方法：H5由Playwright 1.56驱动Microsoft Edge，按390×844与430×932视口访问真实页面并截图；微信小程序由miniprogram-automator连接微信开发者工具自动化端口执行页面操作与截图；云函数由Node.js直接注入内存仓储调用createService，不依赖线上服务空间。运行记录位于验收截图目录。"
)
set_paragraph_text(
    paragraphs[47],
    "自测汇总：H5基础13/13通过；H5进度拖动1/1通过；H5音源错误1/1通过；微信开发者工具11/11通过；云函数本地逻辑21/21通过。合计P＝47，N＝47，Q＝100%。该比例为项目自测口径，不替代教师公布的正式验收用例。"
)
set_paragraph_text(
    paragraphs[48],
    "环境受限项：H5地图Key未配置，底图加载受平台限制；微信定位拒绝回调无法由当前自动化SDK稳定注入，标记待人工验证；uniCloud线上服务空间未绑定，云函数仅完成本地逻辑测试。"
)

# 数据与权限。
set_paragraph_text(
    paragraphs[50],
    "数据层使用 uniCloud 阿里云数据库。客户端不直接写集合，所有个人数据操作经 music_service 云函数校验登录令牌后执行。"
)
set_paragraph_text(
    paragraphs[52],
    "集合及用途：user保存练习账号与scrypt加盐哈希；session保存令牌哈希、用户主键和过期时间；favorite保存ownerId与歌曲业务id；play_history保存ownerId、歌曲id与播放时间；playlist保存ownerId、requestId、标题、简介和歌曲id数组。关系为 user._id→各业务集合.ownerId，session.userId→user._id。"
)
set_paragraph_text(
    paragraphs[53],
    "Schema位于uniCloud-aliyun/database/*.schema.json，索引位于同名.index.json。业务层再次校验账号格式、密码长度、标题长度、歌曲白名单、数组上限与requestId长度。即使绕过页面直接调用云函数，也必须先通过token认证；客户端提交的ownerId不会被作为身份依据。"
)
set_paragraph_text(
    paragraphs[55],
    "云函数返回统一结构{code,data}或{code,message}；页面在请求期间禁用按钮，成功后统一更新已应用数据，失败时保留原状态并提供重试。收藏、历史和歌单均通过稳定业务id访问，不使用数组下标作为持久化主键。"
)

# 插入云函数本地测试表。
cloud_record = json.loads((SHOTS / "云函数逻辑测试记录.json").read_text(encoding="utf-8"))
cloud_rows = [["编号", "测试场景", "类别", "实际结果", "结论"]]
for item in cloud_record["records"]:
    cloud_rows.append([
        item["id"],
        item["name"],
        item["category"],
        item["actual"],
        "通过" if item["pass"] else "失败",
    ])
cloud_table_anchor = paragraphs[55]._p
cloud_table_anchor = add_paragraph_after(
    cloud_table_anchor,
    "表C-1 云函数业务逻辑本地内存测试（21项；不代表线上服务空间联调）",
    size=9.0,
    bold=True,
    align=WD_ALIGN_PARAGRAPH.CENTER,
    color="34405F",
    space_after=3,
)
cloud_table = append_table(doc, cloud_rows, widths=[1.4, 5.2, 1.8, 5.6, 1.4])
cloud_table_anchor.addnext(cloud_table._tbl)

fill_table(tables[7], [
    ["字段及含义", "类型与规则", "校验位置", "必要性／敏感性"],
    ["user.username", "字符串，4-20位字母/数字/_/-，唯一", "界面与Service", "登录标识；非真实姓名"],
    ["user.passwordHash / passwordSalt", "scrypt哈希与随机盐", "auth.js", "高敏感；不保存明文"],
    ["session.tokenHash", "SHA-256令牌哈希，带过期时间", "auth.js / session集合", "高敏感；客户端只持有token"],
    ["favorite.ownerId / trackId", "字符串；联合唯一索引", "Schema与云函数", "个人收藏归属与歌曲白名单"],
    ["play_history.ownerId / trackId", "字符串；playedAt倒序", "Schema与云函数", "最近播放，只返回本人"],
    ["playlist.title / description", "标题1-30字符；简介≤100字符", "music.js", "用户输入；前后端双重校验"],
    ["playlist.trackIds", "歌曲id数组，1-20项且必须在白名单", "music.js", "防止非法资源引用"],
    ["playlist.requestId", "≤100字符，按ownerId幂等", "music.js / 索引", "防止重复提交"],
], header_size=9.0, body_size=8.7)

fill_table(tables[8], [
    ["操作／接口", "输入与调用代码", "输出和异常处理", "数据结果证据"],
    ["注册／登录", "action=register/login；username、password", "成功返回token与用户；错误密码返回INVALID_CREDENTIALS", "CF-01～06"],
    ["收藏新增／查询", "favorite/add、favorite/list；token+trackId", "重复收藏返回duplicated=true；列表仅返回本人", "CF-07～09"],
    ["历史新增／查询", "history/add、history/list；token+trackId", "同一歌曲更新playedAt；按时间倒序", "CF-10"],
    ["歌单创建", "playlist/create；requestId、title、trackIds", "成功返回_id；空标题/空歌曲/非法歌曲被拒绝", "CF-11～15"],
    ["歌单修改／删除", "playlist/update/delete；token+id", "仅ownerId匹配时可操作", "CF-16、CF-19"],
    ["跨账号访问", "账号B读取账号A歌单主键", "返回NOT_FOUND，不泄露记录是否存在", "CF-17/18"],
], header_size=9.0, body_size=8.7)

set_paragraph_text(
    paragraphs[57],
    "可信身份来自登录云函数签发的随机token，服务端只保存其SHA-256哈希并通过session查找userId。云函数不接受客户端自报userId，所有记录读写都附加ownerId=当前用户。退出登录删除session；令牌过期或用户不存在时返回UNAUTHORIZED。客户端只能访问动作白名单，不能直接增删集合。"
)
fill_table(tables[9], [
    ["测试身份与操作", "预期权限", "实际结果与证据"],
    ["未登录用户访问云歌单", "不允许读取/创建个人数据", "H5/WX显示“请先登录”；CF-06/CF-20通过"],
    ["记录所有者读取/修改/删除", "仅能操作本人记录", "CF-09、CF-16、CF-19通过"],
    ["账号B访问账号A歌单", "拒绝且不泄露记录内容", "playlist/list为空；detail/update/delete返回NOT_FOUND；CF-17/18通过"],
], header_size=9.0, body_size=8.8)

set_paragraph_text(
    paragraphs[59],
    "应用只收集练习账号、密码哈希派生值、收藏/历史/歌单数据和用户主动触发定位后的坐标。密码只以scrypt加盐哈希保存，token只保存哈希；页面预览与日志不输出密码原文。定位只在点击“我的位置”时触发，类型为GCJ02，拒绝后仍可选择示例地点。提交版本不含真实AppID、地图Key、账号、密码、证书或云密钥。"
)
set_paragraph_text(
    paragraphs[60],
    "公开数据为课堂提供的广告、歌曲、公共歌单和示例地点；私有数据为登录用户的收藏、历史和云歌单。公开歌单可游客浏览；私有集合关闭客户端直读写并由ownerId隔离。截图仅展示虚构练习界面，不包含登录密码或个人位置。"
)

# D3 D4 D5。
set_paragraph_text(
    paragraphs[63],
    "本轮完成一项真实跨端修复：微信小程序自定义导航页顶部与状态栏/胶囊按钮重叠，H5正常而微信端异常。修复后广告页与播放页的标题、跳过入口均完整可见。"
)
fill_table(tables[10], [
    ["记录项", "填写内容"],
    ["缺陷与复现", "BUG-01；微信开发者工具打开广告页或播放页，顶部按钮/标题被状态栏或右上胶囊遮挡；关联TC02/TC04"],
    ["原因与定位证据", "两个页面使用navigationStyle=custom；仅按状态栏高度计算顶部距离，未考虑微信胶囊按钮边界。H5无胶囊，因此问题只在微信端出现。"],
    ["修改与复测", "新增common/ui.js getCustomNavTop()，通过uni.getMenuButtonBoundingClientRect()计算胶囊底部与新导航间距；广告页和播放页统一调用。复测微信端图B-15、B-18，顶部完整；11/11检查通过，consoleErrors=0。"],
], header_size=9.0, body_size=8.7)

set_paragraph_text(paragraphs[65], "以同一提交版本在H5与微信开发者工具上执行核心流程。微信端使用游客AppID和模拟器，不写成真机结果。")
fill_table(tables[11], [
    ["目标端与版本", "环境／配置", "验证流程或TC编号", "运行结果与证据"],
    ["H5 + Edge", "HBuilderX 5.25；390×844、430×932；deviceScaleFactor=2", "13项基础+进度拖动+音源错误", "13/13、1/1、1/1通过；H5真实运行记录.json；图B-1～B-14"],
    ["微信开发者工具 2.02.0", "iOS模拟器390×844；游客AppID；自动化端口9431", "广告、发现、歌单、播放、游客、登录、搜索、地图共11项", "11/11通过，exceptions=0，consoleErrors=0；微信小程序真实运行记录.json；图B-15～B-25"],
], header_size=9.0, body_size=8.8)

set_paragraph_text(
    paragraphs[67],
    "双端主要差异集中在自定义导航安全区、地图底图和运行身份。H5使用浏览器视口，自定义导航只需状态栏处理；微信端还需避开胶囊按钮。H5地图未配置Key，底图能力受限；微信端使用游客AppID，地图基础组件可显示但仍不等同真实发布环境。两端均使用同一业务数据和rpx/Flex布局，核心交互结果一致。"
)
fill_table(tables[12], [
    ["差异及影响", "原因与处理方案", "复测结果及证据"],
    ["自定义导航顶部位置", "新增getCustomNavTop()，结合状态栏与微信胶囊矩形计算", "广告/播放页顶部不再遮挡；图B-15、B-18"],
    ["地图底图与定位能力", "提交版不填Key和正式AppID；拒绝定位时保留地点列表与歌单入口", "H5记录“Map key not configured”；定位拒绝待人工验证"],
    ["安全区域与底部遮挡", "页面使用safe-area并预留底部播放栏高度", "390px发现/地图和430px发现无横向溢出；FIT-01～03"],
], header_size=9.0, body_size=8.8)

set_paragraph_text(
    paragraphs[69],
    "已完成：多页面导航、启动广告、共享播放、进度拖动、收藏历史、搜索、音乐地图、登录注册、云歌单业务逻辑与双端界面验证。未完成或环境受限：uniCloud线上服务空间绑定与真实云端联调、H5真实地图Key、微信定位拒绝自动化注入、真机与正式小程序发布。后续计划是在取得服务空间和Key后执行同用例云端回归，并补充定位拒绝和真机环境下的跨端测试。"
)

# 项目演示与工程伦理。
set_paragraph_text(
    paragraphs[72],
    "演示形式：GitHub代码仓库。演示材料位置及访问方式：公开仓库 https://github.com/linen202411-eng/2025309431-music-demo-final 。对应项目版本：music-demo-final v2.0.0（versionCode 200）。"
)
set_paragraph_text(
    paragraphs[73],
    "仓库演示顺序：README功能说明→报告需求与设计→H5真实截图→微信开发者工具截图→测试记录JSON→云函数与Schema源码。核心业务覆盖启动广告、发现页、歌单、播放进度、搜索、登录、音乐地图和跨端测试；仓库同时如实说明云端部署、地图Key和定位拒绝待验证项。"
)
set_paragraph_text(
    paragraphs[75],
    "本人完成页面与交互整合、共享播放状态梳理、地图地点与歌单关联、云函数业务逻辑、测试脚本执行、截图整理和报告编写。关键取舍是：使用稳定业务id而非数组下标；把音频控制器与页面解耦；本地先保存、登录后同步；云端所有私有数据以服务端识别的ownerId过滤。"
)
set_paragraph_text(
    paragraphs[77],
    "第三方资源：广告、横幅、封面、图标、地图pin和音频来自课堂提供的“实践06 静态资源.zip”，仅用于课程练习。AI使用说明：本项目使用大语言模型（LLM）辅助完成页面结构草稿、代码审查建议、测试脚本草稿和报告文字整理；关键逻辑、事件行为、权限设计与运行结果均通过实际运行和日志复核。AI生成内容不替代本人对代码和提交结果的理解。"
)
set_paragraph_text(
    paragraphs[78],
    "责任措施：不收集真实姓名或学号；练习账号与密码均为虚构数据；密码哈希、token哈希和ownerId隔离保护账户数据；定位仅在主动点击后请求并可拒绝；提交前扫描页面文本与源码，确认未混入其他同学姓名、学号、真实Key、AppID、密码或定位信息。"
)
set_paragraph_text(
    paragraphs[80],
    "通过本项目掌握了 uni-app 多页面路由、共享音频状态、slider预览与seek、本地缓存、地图marker关联、云函数鉴权和双端自动化测试。不足是当前尚未绑定线上uniCloud服务空间，地图与定位能力受Key和设备条件限制；后续将补充真实云端回归、定位拒绝人工测试、真机测试和更完整的异常日志。"
)
set_paragraph_text(
    paragraphs[81],
    "本人确认报告、代码与测试记录真实，个人贡献、第三方及AI使用情况已如实说明。\n学生签名：____________________　　　日期：" + REPORT_DATE
)

# 清除模板中的填写提示，替换为实际来源、AI辅助范围与工程伦理措施。
fill_table(doc.tables[23], [
    ["资源或工具", "来源／授权依据", "实际使用范围", "本人修改及验证"],
    ["图片、音视频与地图图标", "课堂提供的《实践06 静态资源.zip》，仅用于课程练习", "static/ads、banners、images、audio、map、player等本地资源", "逐项检查路径与格式，在H5和微信开发者工具验证显示与播放"],
    ["大语言模型（LLM）辅助", "2026-12-03使用；辅助生成代码结构草稿、审查建议、测试脚本草稿和报告文字整理", "页面结构、测试脚本、报告表达；未直接采用任何真实账号、密钥或他人身份信息", "关键逻辑通过实际运行、控制台日志、自动化截图和本地云函数测试复核"],
    ["项目代码与报告图", "本人整合、修改并编写", "pages、common、components、uniCloud-aliyun、scripts及报告中的导航图和数据流图", "完成双端运行、问题修复、21项云函数逻辑测试和47项自测记录"],
], header_size=9.0, body_size=8.4)

fill_table(doc.tables[24], [
    ["责任事项", "实际措施与设计理由", "实现或验证证据"],
    ["隐私与用户权益", "不采集真实姓名、学号或定位轨迹；账号均为虚构练习数据；定位仅在用户主动点击后请求，拒绝后仍可浏览地点和歌单", "pages/login/login.vue、pages/map/map.vue；提交前页面文本与源码扫描记录"],
    ["数据与账户安全", "密码使用scrypt加盐哈希；会话仅保存token哈希；私有数据由服务端识别的ownerId隔离；日志不输出密码原文", "uniCloud-aliyun/cloudfunctions/music_service/auth.js、music.js；CF-01～CF-21"],
    ["知识产权与素材使用", "课堂素材仅用于课程练习；外部依赖与工具用途在报告中列明；不提交真实AppID、地图Key、证书或云密钥", "素材来源表、manifest.json空白占位配置、最终压缩包隐私扫描"],
], header_size=9.0, body_size=8.4)

# 页脚页码。
footer = doc.sections[0].footer
if footer.paragraphs:
    add_page_number_field(footer.paragraphs[0])
    footer.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER

# 统一调整所有表格文字字体，避免模板中缺少中文字体。
for table in doc.tables:
    set_table_borders(table)
    for row in table.rows:
        for cell in row.cells:
            set_cell_margins(cell)
            for paragraph in cell.paragraphs:
                for run in paragraph.runs:
                    if run.font.name != "Consolas":
                        set_run_font(run, size=run.font.size.pt if run.font.size else 8.8)

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# 兜底清理模板中的示例文字，避免因模板修订标记导致固定段落索引失效。
for paragraph in doc.paragraphs:
    if "按设计与需求任务书" in paragraph.text:
        set_paragraph_text(
            paragraph,
            "按本项目实际实现列出核心功能、关键技术点、代码位置和运行证据，覆盖正常操作、边界输入与异常恢复。",
        )

doc.save(str(OUTPUT))
print(OUTPUT)
