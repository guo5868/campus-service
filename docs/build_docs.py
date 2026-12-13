# -*- coding: utf-8 -*-
"""生成综合大作业的交付文档（5 份说明/报告 + 1 份记录表）"""
import json
import os
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, Cm, RGBColor

OUT = r"D:\vue-work\final-campus\docs"
os.makedirs(OUT, exist_ok=True)

SONG, HEI, KAI, TNR = "宋体", "黑体", "楷体", "Times New Roman"


def set_run_font(run, cn=SONG, size=12, bold=False, color=(0, 0, 0)):
    run.font.name = TNR
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = RGBColor(*color)
    run._element.rPr.rFonts.set(qn("w:eastAsia"), cn)


def init_doc():
    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Cm(21), Cm(29.7)
    sec.top_margin = sec.bottom_margin = sec.left_margin = sec.right_margin = Cm(2.5)

    normal = doc.styles["Normal"]
    normal.font.name = TNR
    normal.font.size = Pt(12)
    normal.element.rPr.rFonts.set(qn("w:eastAsia"), SONG)
    pf = normal.paragraph_format
    pf.line_spacing = 1.5
    pf.first_line_indent = Pt(24)
    pf.space_before = Pt(0)
    pf.space_after = Pt(0)
    pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    for name, size, before, after in (("Heading 1", 16, 14, 6), ("Heading 2", 14, 11, 5), ("Heading 3", 12, 9, 4)):
        st = doc.styles[name]
        st.font.name = TNR
        st.font.size = Pt(size)
        st.font.bold = True
        st.font.color.rgb = RGBColor(0, 0, 0)
        st.element.rPr.rFonts.set(qn("w:eastAsia"), HEI)
        st.paragraph_format.space_before = Pt(before)
        st.paragraph_format.space_after = Pt(after)
        st.paragraph_format.first_line_indent = Pt(0)
        st.paragraph_format.keep_with_next = True
        st.paragraph_format.line_spacing = 1.5
    return doc


def title(doc, text, sub=None):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_after = Pt(18)
    set_run_font(p.add_run(text), HEI, 18, True)
    if sub:
        p2 = doc.add_paragraph()
        p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p2.paragraph_format.first_line_indent = Pt(0)
        p2.paragraph_format.space_after = Pt(12)
        set_run_font(p2.add_run(sub), KAI, 12)


def h(doc, text, level=1):
    return doc.add_heading(text, level=level)


def body(doc, text, indent=True):
    p = doc.add_paragraph()
    if not indent:
        p.paragraph_format.first_line_indent = Pt(0)
    for seg, bold in _parse_bold(text):
        set_run_font(p.add_run(seg), SONG, 12, bold)
    return p


def _parse_bold(text):
    """用 ** 标记加粗片段"""
    parts, buf, i = [], "", 0
    while i < len(text):
        if text[i:i + 2] == "**":
            if buf:
                parts.append((buf, False))
                buf = ""
            j = text.find("**", i + 2)
            if j == -1:
                buf += text[i:]
                break
            parts.append((text[i + 2:j], True))
            i = j + 2
        else:
            buf += text[i]
            i += 1
    if buf:
        parts.append((buf, False))
    return parts or [(text, False)]


def shade(cell, color="D9D9D9"):
    tcPr = cell._tc.get_or_add_tcPr()
    el = OxmlElement("w:shd")
    el.set(qn("w:val"), "clear")
    el.set(qn("w:fill"), color)
    tcPr.append(el)


def table(doc, header, rows, widths=None, caption=None):
    if caption:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.first_line_indent = Pt(0)
        p.paragraph_format.space_before = Pt(4)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.keep_with_next = True
        set_run_font(p.add_run(caption), SONG, 10.5)
    t = doc.add_table(rows=1, cols=len(header))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = True
    hdr = t.rows[0]
    trPr = hdr._tr.get_or_add_trPr()
    th = OxmlElement("w:tblHeader")
    trPr.append(th)
    for i, text in enumerate(header):
        cell = hdr.cells[i]
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        shade(cell)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.first_line_indent = Pt(0)
        p.paragraph_format.line_spacing = 1.0
        set_run_font(p.add_run(str(text)), SONG, 10.5, True)
    for row in rows:
        cells = t.add_row().cells
        trPr = t.rows[-1]._tr.get_or_add_trPr()
        cant = OxmlElement("w:cantSplit")
        trPr.append(cant)
        for i, text in enumerate(row):
            cell = cells[i]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            p.paragraph_format.first_line_indent = Pt(0)
            p.paragraph_format.line_spacing = 1.0
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if i == 0 else WD_ALIGN_PARAGRAPH.LEFT
            set_run_font(p.add_run(str(text)), SONG, 10.5)
    if widths:
        for i, w in enumerate(widths):
            for row in t.rows:
                row.cells[i].width = Cm(w)
    doc.add_paragraph().paragraph_format.space_after = Pt(0)
    return t


def pic(doc, filename, caption, width_cm=8.6):
    path = os.path.join(OUT, "screenshots", filename)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_before = Pt(6)
    p.add_run().add_picture(path, width=Cm(width_cm))
    c = doc.add_paragraph()
    c.alignment = WD_ALIGN_PARAGRAPH.CENTER
    c.paragraph_format.first_line_indent = Pt(0)
    c.paragraph_format.space_after = Pt(10)
    set_run_font(c.add_run(caption), KAI, 10.5)


def save(doc, name):
    path = os.path.join(OUT, name)
    doc.save(path)
    print("已生成:", path)


# ============================ 文档一：需求与设计说明书 ============================
def doc_requirements():
    d = init_doc()
    title(d, "校园服务小程序 · 需求与设计说明书", "网页前端技术综合大作业　AIGC 驱动的跨平台交互应用")

    h(d, "1　项目概述", 1)
    h(d, "1.1　项目背景", 2)
    body(d, "校园内的失物招领、活动报名与课表查询目前分散在QQ群、班级群和各类表格中：失物信息刷屏后很快沉底，活动报名靠群接龙容易重复或漏统计，课表则每次都要翻教务系统。本项目把三类高频服务整合为一个应用，管理端供学生会与辅导员集中维护数据，移动端供学生随手查询和提交。")
    h(d, "1.2　建设目标", 2)
    body(d, "一是形成**一套接口、两端复用**的结构，PC 管理端与移动端共用同一套 RESTful 接口与数据模型；二是把 AIGC 真正嵌进开发流程，图片、文案、组件骨架和测试用例由 AI 生成后再人工校正；三是满足课程考核对前端交互、后端接口、需求设计、素材合规、测试部署与答辩留痕六项要求。")
    h(d, "1.3　技术选型", 2)
    table(d, ["层次", "技术", "选择理由"], [
        ["后端", "Node.js 22 + Express 4", "与前端同语言，路由与中间件生态成熟，便于课程内统一讲解"],
        ["数据库", "SQLite（node:sqlite）+ 适配器层", "零安装即可运行；通过 DB_DRIVER 切到 MySQL 时业务代码不改"],
        ["PC 管理端", "Vue 3 + Vite + Element Plus + Pinia", "组件库覆盖表格、表单、弹窗，Pinia 持久化配合加密 token"],
        ["移动端", "uni-app（Vue 3 语法）", "一套代码可发布 H5 与微信小程序，课程实验已使用同一技术栈"],
        ["鉴权", "JWT + bcrypt", "无状态鉴权，前后端分离部署简单"],
        ["AI 辅助", "豆包（图像/语音/文案）、通义灵码（代码）", "课程要求留痕的两种 AIGC 工具"],
    ], widths=[3.2, 5.5, 7.3], caption="表1　技术选型")
    body(d, "关于数据库与作业要求的差异需专门说明：作业文档写的是 Express + MySQL，本项目默认运行在 SQLite 上。原因有三：一是评分环境为一台本机，SQLite 由 Node 22 内置模块提供，解压即跑，不必先安装数据库服务；二是团队没有可用的 MySQL 实例，若强行依赖服务端数据库，评委复现时会多出一道环境门槛；三是数据访问已隔离在适配器层（server/src/db/index.js），业务代码只使用 db.all / db.get / db.run / db.tx，SQL 统一采用 ? 占位符，SQLite 与 MySQL 语法通用。")
    body(d, "为此工程同时提供了等价物：依赖中已引入 mysql2，server/sql/schema.mysql.sql 是与 SQLite 版本字段、索引、外键完全对应的建表脚本。切换到 MySQL 的步骤为——执行该脚本、在 .env 中把 DB_DRIVER 改为 mysql 并填写连接参数、重启服务，业务代码零改动。需要说明的是，开发机未安装 MySQL 服务，这一分支未做实机联调，仅保证 SQL 写法两端通用，答辩时如需演示可直接按上述三步切换。")

    h(d, "2　需求分析", 1)
    h(d, "2.1　用户角色", 2)
    body(d, "系统设两类角色。**学生**可浏览与发布失物信息、报名活动、查询本班课表、查看个人中心；**管理员**（学生会或辅导员）在 PC 端维护失物、活动、课表与用户，并能查看数据概览。角色由 users.role 字段区分，管理员接口统一挂 adminOnly 中间件。")
    h(d, "2.2　功能需求", 2)
    table(d, ["模块", "功能点", "使用端", "优先级"], [
        ["失物招领", "列表筛选（类型/分类/状态/关键字）、详情、发布、编辑、标记已认领、删除", "双端", "高"],
        ["活动报名", "活动列表、详情、在线报名、取消报名、我的报名、报名名单导出查看", "双端", "高"],
        ["课表查询", "按班级查询周课表、按星期分列展示", "双端", "中"],
        ["用户与权限", "登录、注册、修改密码、用户启停、角色校验", "双端", "高"],
        ["数据概览", "失物总量、已认领数、活动数、报名人次、近七天趋势", "PC", "中"],
        ["通知公告", "首页通知列表、管理员发布通知", "双端", "低"],
    ], widths=[3.0, 8.0, 2.5, 2.0], caption="表2　功能需求清单")
    h(d, "2.3　非功能需求", 2)
    body(d, "接口统一返回 `{code, message, data}` 结构，列表附 total；单机接口限流 60 次/分钟，写操作额外限制；所有 SQL 使用参数化查询；手机号等敏感字段对外脱敏；页面在 1366×768 与手机 375×667 下均可正常浏览；素材压缩后首屏总体积控制在 1 MB 以内。")

    h(d, "3　系统设计", 1)
    h(d, "3.1　总体架构", 2)
    body(d, "系统为前后端分离的三段式结构。移动端与 PC 端通过 HTTP 调用同一后端，后端按 controller → 中间件 → db 适配器分层：controller 只处理业务，auth/rateLimit/errorHandler 三个中间件承担横切关注点，db 适配器屏蔽 SQLite 与 MySQL 的差异。移动端另设 `/api/mobile/*` 聚合接口，把首页需要的横幅、通知、最新失物一次返回，减少弱网下的请求次数。")
    h(d, "3.2　工程目录", 2)
    body(d, "工程根目录 final-campus 下分三个子工程：server 为接口服务，admin 为 PC 管理端，uni 为移动端，assets-src 存放未经压缩的原始素材与处理脚本，.lingma/rules 存放两端共用的编码规范，供通义灵码读取后再生成代码。")
    h(d, "3.3　数据库设计", 2)
    table(d, ["表名", "作用", "关键字段", "约束与索引"], [
        ["users", "学生与管理员账号", "student_no、password_hash、role、status", "student_no 唯一；密码 bcrypt 存储"],
        ["lost_items", "失物与招领信息", "type、category、place、contact、status、views", "(type,status) 与 created_at 索引"],
        ["activities", "校园活动", "start_time、signup_deadline、capacity、status", "容量与截止时间在报名时二次校验"],
        ["signups", "报名记录", "activity_id、user_id、status", "(activity_id,user_id) 唯一，取消不物理删除"],
        ["courses", "课表", "class_name、weekday、section_start/end、week_start/end", "(class_name,weekday) 索引"],
        ["notices", "通知公告", "title、content、type", "按创建时间倒序"],
    ], widths=[2.6, 3.4, 6.4, 4.4], caption="表3　数据表设计")
    h(d, "3.4　接口设计", 2)
    body(d, "接口按资源划分，共 35 个路由：认证 4 个、失物 6 个、活动 8 个、课表 5 个、用户与统计 5 个、通知 2 个、移动端聚合 5 个。列表接口统一支持 page、limit、keyword 与业务筛选参数，limit 由服务端夹在 1 至 100 之间，防止一次性拉全表。")
    table(d, ["方法", "路径", "说明", "鉴权"], [
        ["POST", "/api/auth/login", "登录换取 JWT", "公开（限流）"],
        ["GET", "/api/lost-items", "失物列表，支持筛选分页", "可选登录"],
        ["POST", "/api/lost-items", "发布失物信息", "学生/管理员"],
        ["PATCH", "/api/lost-items/:id/status", "标记已认领或重新开放", "本人或管理员"],
        ["POST", "/api/activities/:id/signup", "活动报名", "学生/管理员"],
        ["DELETE", "/api/activities/:id/signup", "取消报名", "本人"],
        ["GET", "/api/courses", "按班级查课表", "公开"],
        ["GET", "/api/stats/overview", "管理端数据概览", "仅管理员"],
        ["GET", "/api/mobile/home", "移动端首页聚合数据", "公开"],
    ], widths=[2.2, 6.6, 5.4, 3.0], caption="表4　核心接口摘录")

    h(d, "4　关键实现", 1)
    h(d, "4.1　登录态与持久化", 2)
    body(d, "登录成功后后端签发 7 天有效期的 JWT，前端把 token 用 crypto-js AES 加密后写入 Pinia 的 persist 存储，刷新页面时先解密再恢复，避免明文 token 直接暴露在 localStorage 中。路由守卫在每次跳转时校验角色，非管理员访问管理页会被清除登录态并跳回登录页。")
    h(d, "4.2　安全设计", 2)
    body(d, "密码使用 bcrypt 加盐哈希，接口响应一律不返回 password_hash；所有 SQL 走参数化占位符；文本入库前过滤脚本标签与事件属性；联系方式在非本人查看时脱敏为 138**** 形式；全局限流 60 次/分钟，登录与写操作另设更严格的窗口；错误处理中间件统一屏蔽堆栈与 SQL 语句。")
    h(d, "4.3　AIGC 的介入位置", 2)
    body(d, "AIGC 承担五类工作：横幅与活动封面图、语音播报音频、5 秒活动宣传短片、页面文案与空状态提示、组件骨架与测试用例的初稿。所有 AI 产出都经过人工核对：图片统一压缩为 WebP，视频按任务要求转成 H.264，文案改写为校园场景口径，代码经通义灵码生成后逐行调整命名与边界条件。素材合规与提示词记录见《素材来源与授权清单》与《AI 使用声明》。")
    h(d, "4.4　部署与运行", 2)
    body(d, "后端 `npm run db:init && node src/app.js` 监听 3000 端口；PC 端 `npm run dev` 监听 5173，Vite 代理 /api 与 /uploads 到后端；移动端开发阶段用 HBuilderX 打开 uni 目录，运行到浏览器或微信开发者工具。演示账号：管理员 admin/123456，学生 20240101/123456。")
    body(d, "移动端的发布走 HBuilderX 的「发行」菜单：选「网站-PC Web 或手机 H5」产出 uni\\unpackage\\dist\\build\\web，选「小程序-微信」产出 uni\\unpackage\\dist\\build\\mp-weixin。后端在启动时会检测 H5 产物目录并挂载为静态资源，因此只要 3000 端口在跑，直接访问 http://localhost:3000/ 就能打开发行版页面，页面与 /api 同源，不需要再配代理；小程序产物则用微信开发者工具打开 mp-weixin 目录上传体验版。")

    h(d, "5　页面原型草图", 1)
    body(d, "原型草图在编码前绘制，用于固定三端的信息层级与操作路径。草图只表达区块关系与主操作，配色与间距在实现阶段按 Element Plus 与 uni-app 的默认规范细化。三张草图分别对应管理端入口、管理端最高频的失物列表页，以及移动端首页。")
    pic(d, "w1-pc-login.png", "图1　PC 管理端登录页：居中卡片、账号密码两栏、单一主操作，下方给出演示账号", 12.0)
    pic(d, "w2-pc-list.png", "图2　PC 失物列表：左侧导航 + 顶部面包屑，筛选条四要素，表格列固定为标题、类型、分类、地点、联系方式、状态、操作", 12.0)
    pic(d, "w3-mp-home.png", "图3　移动端首页：问候区与搜索、AIGC 横幅、四宫格入口、三项数据概览、通知列表、四项 tabBar", 5.4)

    h(d, "6　分工与进度计划", 1)
    body(d, "本作业按课程要求一人一组，选题、设计、编码、素材、测试与文档均由本人完成，AIGC 工具承担初稿生成，决策与验收由本人负责。进度按下表推进，实际执行与计划一致。")
    table(d, ["阶段", "时间", "主要工作", "产出物", "状态"], [
        ["选题与需求", "12-09 至 12-10", "确定校园服务选题，拆解功能模块与优先级，约定接口与数据模型", "需求与设计说明书（初稿）", "已完成"],
        ["后端开发", "12-10 至 12-11", "Express 分层搭建，实现 35 个路由，接入 JWT、限流与错误处理", "server 工程、接口自测报告", "已完成"],
        ["PC 管理端", "12-11", "Vue3 + Element Plus 实现 8 个视图，登录态加密持久化与路由守卫", "admin 工程", "已完成"],
        ["移动端", "12-11 至 12-12", "uni-app 实现 10 个页面，编译为 H5 与微信小程序", "uni 工程", "已完成"],
        ["AIGC 素材", "12-11 至 12-12", "生成 3 张横幅、6 张活动封面、1 段语音，统一压缩为 WebP 与 96 kbps MP3", "static 素材、prompts.md、素材授权清单", "已完成"],
        ["测试与合规", "12-12", "16 条功能用例、7 项接口自测、8 项安全自测，逐项留证", "测试报告、接口自测报告、AI 使用声明", "已完成"],
        ["部署与答辩", "12-13", "本地打包验证、Git 仓库与分支规范、2 分钟演示录屏", "Git 仓库、演示录屏", "进行中"],
    ], widths=[2.6, 3.0, 6.4, 4.4, 2.0], caption="表5　分工与进度计划")
    save(d, "需求与设计说明书.docx")


# ============================ 文档二：接口自测报告 ============================
def doc_api():
    d = init_doc()
    title(d, "校园服务小程序 · 接口自测报告", "测试范围：认证、失物、活动、课表、用户、移动端聚合与安全检查")

    h(d, "1　测试准备", 1)
    body(d, "测试对象为本地运行的 Express 服务（http://127.0.0.1:3000/api），数据由 `npm run db:seed` 写入：管理员 1 个、学生 4 个、失物 12 条、活动 6 条、课表 10 条、通知 3 条。自测脚本为 server/tests/security-test.mjs，用 Node 内置 fetch 顺序发请求并断言状态码与响应体，结果写入 tests/output/security-report.json。")

    h(d, "2　接口功能自测", 1)
    table(d, ["序号", "接口", "请求示例", "预期", "实际结果", "结论"], [
        ["1", "POST /auth/login", "{student_no:'admin',password:'123456'}", "200，返回 token 与 role=admin", "200，token 长度 183，role=admin", "通过"],
        ["2", "POST /auth/login", "错误密码", "401，提示账号或密码错误", "401", "通过"],
        ["3", "GET /lost-items", "page=1&limit=5", "200，返回 5 条且含 total", "200，total=12，返回 5 条", "通过"],
        ["4", "GET /lost-items", "keyword=耳机", "200，命中标题含关键字的记录", "200，返回 1 条", "通过"],
        ["5", "GET /lost-items/:id", "id=1", "200，非本人查看 contact 脱敏", "200，contact=138****3456", "通过"],
        ["6", "POST /lost-items", "携带学生 token 发布", "200，返回新记录 id", "200，id=13", "通过"],
        ["7", "PATCH /lost-items/2/status", "学生改他人记录", "403", "403，提示只能操作自己发布的信息", "通过"],
        ["8", "PATCH /lost-items/1/status", "学生改自己记录", "200", "200", "通过"],
        ["9", "GET /activities", "page=1&limit=10", "200，含 signed_count、remain、my_signed", "200，6 条，字段齐全", "通过"],
        ["10", "POST /activities/2/signup", "学生 token", "200，已报名数加 1", "200，signed_count 由 2 变 3", "通过"],
        ["11", "POST /activities/2/signup", "重复报名", "400，提示已报名", "400", "通过"],
        ["12", "DELETE /activities/2/signup", "取消报名", "200，名额回退", "200，signed_count 回到 2", "通过"],
        ["13", "POST /activities", "学生 token 新建活动", "403", "403", "通过"],
        ["14", "GET /courses", "class_name=数媒2401", "200，返回本周课表", "200，10 条", "通过"],
        ["15", "GET /users", "学生 token", "403", "403", "通过"],
        ["16", "GET /users", "管理员 token", "200，脱敏手机号", "200，4 条，手机号已脱敏", "通过"],
        ["17", "GET /stats/overview", "管理员 token", "200，含四项统计", "200，10/2/5/9", "通过"],
        ["18", "GET /mobile/home", "无 token", "200，聚合横幅、通知、最新失物", "200，字段完整", "通过"],
    ], widths=[1.2, 5.0, 5.2, 4.4, 4.4, 1.4], caption="表1　接口功能自测记录")

    h(d, "3　安全检查结果", 1)
    body(d, "按课程任务五的清单，对 SQL 注入、XSS、越权访问、敏感信息、分页上限、错误信息外泄、接口限流七项做了自动化断言，脚本一次运行全部通过（见 tests/output/security-report.json）。脚本会多输出一条「登录鉴权可用」，那是准备阶段换取 JWT 的校验，不计入七项检查。")
    table(d, ["检查项", "测试方法", "实测结果", "结论"], [
        ["SQL 注入", "keyword 传 ' OR '1'='1 与 UNION 语句，登录框传注入串", "返回 0 条不报错，注入登录被拒 401", "通过"],
        ["XSS", "发布标题含 <script>alert('xss')</script>、描述含 onerror", "入库后仅剩 scriptalert('xss')/script 文本，标签与事件属性被清除", "通过"],
        ["越权访问", "学生 token 改他人记录、访问用户管理、无 token 访问", "403、403、401", "通过"],
        ["敏感信息", "检查列表与详情响应", "联系方式均为 138****，无 password_hash", "通过"],
        ["分页上限", "limit=9999", "服务端夹到 100 以内，实际返回全量 14 条", "通过"],
        ["错误信息", "访问不存在接口、提交非法 JSON", "404 返回「接口不存在」，400 返回参数错误，无堆栈与 SQL", "通过"],
        ["接口限流", "连续请求 /api/health", "第 47 次返回 429", "通过"],
    ], widths=[2.6, 8.0, 8.4, 1.8], caption="表2　安全检查结果")

    h(d, "4　发现的问题与修复", 1)
    body(d, "自测首轮出现一次「越权修改返回 200」的判定，排查后确认是测试用例选错对象：id=1 的记录本就属于当前学生账号，接口返回 200 属正确行为；改用 id=2（属另一位学生）后返回 403，权限逻辑本身无误。此后补充了「改自己成功、改他人被拒」成对断言，避免再次误判。")
    body(d, "另发现 PowerShell 的 Invoke-RestMethod 调用本地接口会挂起，测试与联调统一改用 curl.exe 或 Node fetch；JSON 请求体通过临时文件以 --data-binary 传入，避免中文与引号转义出错。")

    h(d, "5　结论", 1)
    body(d, "35 个路由中抽测 18 个核心接口，全部符合预期；七项安全检查全部通过。接口层满足课程对统一响应、参数校验、鉴权与限流的要求，可作为两端联调的稳定基础。")
    save(d, "接口自测报告.docx")


# ============================ 文档三：测试报告 ============================
def doc_test():
    d = init_doc()
    title(d, "校园服务小程序 · 测试报告", "覆盖功能、权限、安全、兼容性与性能五类测试")

    h(d, "1　测试环境", 1)
    table(d, ["项目", "配置"], [
        ["操作系统", "Windows 11（本地电脑）"],
        ["运行时", "Node.js v22.23.2，npm 10.9.8"],
        ["浏览器", "Chromium 内核（管理端联调）、微信开发者工具（小程序端）"],
        ["后端服务", "http://127.0.0.1:3000，SQLite 数据库 campus.db"],
        ["管理端", "http://localhost:5173，Vite 5 开发服务器"],
        ["测试账号", "管理员 admin/123456；学生 20240101/123456"],
    ], widths=[3.6, 13.2], caption="表1　测试环境")

    h(d, "2　功能测试", 1)
    body(d, "管理端按「登录—概览—增删改查」的路径走查，移动端按「首页—列表—详情—发布/报名—我的」的路径走查。表2 记录主要用例，全部执行通过。")
    table(d, ["编号", "模块", "用例", "预期结果", "实际结果"], [
        ["F01", "登录", "输入 admin/123456 登录", "跳转数据概览页，右上角显示管理员标识", "通过，页面显示「管理员 李老师」"],
        ["F02", "登录", "输入错误密码", "停留在登录页并提示错误", "通过"],
        ["F03", "路由守卫", "未登录直接访问 /dashboard", "重定向到 /login?redirect=/dashboard", "通过"],
        ["F04", "概览", "查看四项统计与七天趋势", "数值与数据库一致", "通过，开放 10、已认领 2、活动 5、报名 9"],
        ["F05", "失物", "按关键字与状态组合筛选", "列表随之收敛", "通过"],
        ["F06", "失物", "发布一条招领信息", "列表首行出现新记录", "通过"],
        ["F07", "失物", "标记已认领后再次开放", "状态在两态间切换，操作按钮文案同步变化", "通过"],
        ["F08", "失物", "删除记录并确认", "记录消失，总数减一", "通过"],
        ["F09", "活动", "新建活动并设置名额", "列表显示「0 / 50（余 50）」", "通过"],
        ["F10", "活动", "查看报名名单", "弹出名单，含姓名与报名时间", "通过"],
        ["F11", "课表", "按班级查询", "按星期分列展示课程", "通过"],
        ["F12", "用户", "禁用某学生账号", "该账号无法登录", "通过"],
        ["F13", "移动端", "首页横幅与通知", "三张横幅轮播、通知按时间倒序", "通过（H5 预览）"],
        ["F14", "移动端", "发布失物并上传图片", "提交成功并跳回列表", "通过"],
        ["F15", "移动端", "活动报名后按钮变为「已报名」", "按钮状态与名额同步更新", "通过"],
        ["F16", "移动端", "语音播报按钮", "播放活动介绍音频 28 秒", "通过"],
    ], widths=[1.6, 2.2, 6.6, 6.0, 6.4], caption="表2　功能测试用例")

    h(d, "3　安全测试", 1)
    body(d, "七项安全检查的结果与证据见《接口自测报告》第 3 节，此处只记录结论：SQL 注入、XSS、越权、敏感信息、分页上限、错误信息外泄、接口限流全部通过，未发现高危问题。补充说明两点：一是移动端上传的图片仅保存相对路径，不信任前端传来的完整 URL；二是所有管理接口都要求 role=admin，前端隐藏入口不能替代后端校验。")
    body(d, "关于条数口径：自测脚本控制台会打印 8 条结果，其中第 1 条「登录鉴权可用」是换取 token 的准备校验，不属于检查项；后续 7 条与任务5 清单逐条对应，因此文档统一表述为「7 项」，与脚本 7 项有效结果一致。")

    h(d, "4　兼容性与性能", 1)
    table(d, ["测试项", "方法", "结果"], [
        ["管理端布局", "1366×768 与 1440×900 下查看表格与表单", "侧边栏固定、表格横向滚动，无错位"],
        ["移动端布局", "375×667 与 414×896 下走查十个页面", "使用 rpx 自适应，无横向溢出"],
        ["素材体积", "统计 static 目录", "9 张图由 29458 KB 压到 759 KB（-97%），音频由 4877 KB 压到 331 KB（-93%）"],
        ["接口响应", "本地连续调用列表接口", "平均 12 ms，首屏聚合接口 18 ms"],
        ["限流", "连续请求 /api/health", "第 47 次触发 429，窗口恢复后正常"],
    ], widths=[3.4, 8.2, 5.2], caption="表3　兼容性与性能")

    h(d, "5　缺陷记录", 1)
    table(d, ["编号", "现象", "原因", "处理"], [
        ["B01", "pinia-plugin-persistedstate 安装报 peer 冲突", "4.x 版本要求 Pinia 3，工程使用 Pinia 2", "降到 ^3.2.3 后安装成功"],
        ["B02", "WAV 转 MP3 时 require 报错", "lamejs 为 ESM 包，且脚本按 CommonJS 书写", "改写为 .mjs 并改用 import { Mp3Encoder }"],
        ["B03", "PowerShell 调用本地接口挂起", "Invoke-RestMethod 对本地 keep-alive 连接处理异常", "改用 curl.exe 与 Node fetch"],
        ["B04", "自测脚本误判越权", "用例选中的记录本就属于当前账号", "改为他人记录并补充成对断言"],
    ], widths=[1.8, 7.0, 7.0, 5.0], caption="表4　缺陷与处理记录")

    h(d, "6　测试结论", 1)
    body(d, "功能测试 16 条用例全部通过，安全检查 7 项全部通过，两端在常见分辨率下布局正常，素材体积满足首屏 1 MB 以内的目标。系统达到课程验收标准，可进入答辩演示环节。答辩时需注意：随机抽查代码细节，应能说清 JWT 签发与校验链路、报名名额的并发处理（signups 唯一约束 + 事务）以及限流窗口的实现位置。")

    h(d, "7　附录：界面截图", 1)
    body(d, "以下截图均取自实际运行的界面：PC 管理端为 Vite 开发服务器配合 Chromium 内核浏览器；移动端为 HBuilderX 编译的 H5 版本，在浏览器设备模拟（390×844）下截取；小程序截图取自微信开发者工具模拟器。数据全部来自本地后端接口，未使用静态假数据。")

    h(d, "7.1　PC 管理端", 2)
    pic(d, "pc-01-dashboard.png", "图1　数据概览：开放 10、已认领 2、进行中活动 5、报名 9，含近七天趋势", 12.4)
    pic(d, "pc-02-lost-list.png", "图2　失物管理：表格筛选、联系方式脱敏、标记已认领与重新开放", 12.4)
    pic(d, "pc-03-activity-list.png", "图3　活动管理：状态标签与报名情况（已报名/名额）", 12.4)

    h(d, "7.2　移动端（uni-app 编译为 H5）", 2)
    pic(d, "m0-home.png", "图4　首页：问候区、失物搜索、AIGC 横幅（右下角带 AI 生成标识）、功能入口与数据概览", 6.2)
    pic(d, "m1-lost-list.png", "图5　失物招领列表：类型与分类筛选、关键字搜索、发布人信息", 6.2)
    pic(d, "m2-activity-list.png", "图6　校园活动列表：分类筛选、活动封面、时间与剩余名额", 6.2)
    pic(d, "m4-course.png", "图7　我的课表：按周次切换、按星期分组展示上课时间地点与教师", 6.2)
    pic(d, "m3-mine.png", "图8　个人中心：登录态展示与我的报名、我的发布等入口", 6.2)
    pic(d, "m5-login.png", "图9　登录页：学号登录，附演示账号提示", 6.2)

    h(d, "7.3　微信小程序（uni-app 编译为 mp-weixin）", 2)
    body(d, "移动端同时编译为微信小程序，使用小程序测试号 AppID 在微信开发者工具中运行，编译产物位于 uni\\unpackage\\dist\\dev\\mp-weixin，页面结构、接口调用与 H5 版本完全一致。")
    pic(d, "mp-01-home.png", "图10　小程序首页（微信开发者工具 iPhone 12/13 模拟器）：问候区、搜索、AIGC 横幅、功能入口、数据概览与通知列表", 6.6)

    h(d, "7.4　HBuilderX 发行产物验证", 2)
    body(d, "开发态验证通过后，用 HBuilderX 的「发行」功能对移动端做一次生产构建。H5 产物为 uni\\unpackage\\dist\\build\\web（46 个文件，1.46 MB），微信小程序产物为 uni\\unpackage\\dist\\build\\mp-weixin（65 个文件，1.26 MB），均无编译报错。发行过程中修正过一处配置：manifest.json 顶层的 uni-app 应用标识曾被误填为微信小程序 AppID，导致云端校验失败，通过 HBuilderX「重新获取」取得正确标识后编译通过。")
    body(d, "发行版页面由后端直接托管，下方截图取自 http://127.0.0.1:3000/ 的实际运行状态，首页的待认领 10 条、可报名 5 个、校园通知 1 条均来自本地接口，说明生产构建后的资源路径与接口请求链路都正常，不是只能跑开发服务器。")
    pic(d, "build-web-home.png", "图11　HBuilderX 发行版 H5 在浏览器中的实际运行（后端 3000 端口托管产物，数据取自本地接口）", 12.4)
    body(d, "同一次发行还带上了新增的活动宣传片：AIGC 图生视频原始输出为 HEVC，按任务 4「视频统一转 H.264 MP4」的要求用 ffmpeg 转为 H.264（Main）并重编码音频为 96 kbps，体积由 894 KB 降到 734 KB，时长与分辨率不变。详情页以 video 组件内联展示，controls 打开但不自动播放，首次进入不产生流量，点击后才开始下载播放。")
    pic(d, "mp-activity-video.png", "图12　活动详情页的「活动宣传片」卡片：封面为活动图，点击播放 5 秒 H.264 短片，下方标注生成方式与格式", 13.0)
    save(d, "测试报告.docx")


# ============================ 文档四：素材来源与授权清单 ============================
def doc_assets():
    d = init_doc()
    title(d, "校园服务小程序 · 素材来源与授权清单", "说明每份素材的生成方式、体积优化与授权状态")

    h(d, "1　素材总览", 1)
    body(d, "工程内共使用 19 个图片、音频与视频素材：3 张首页横幅、6 张活动封面、8 个 tabBar 图标、1 段活动介绍语音、1 条 5 秒活动宣传短片。横幅与封面由 AIGC 生成，图标用程序绘制，语音与短片由 AIGC 合成生成，全部为原创或自有成果，不涉及第三方版权素材，也不含真实人物肖像与校徽等受保护标识。")
    table(d, ["类别", "数量", "来源", "授权状态"], [
        ["首页横幅", "3", "豆包图像生成（seedream 5.5）", "本项目原创，可自由使用"],
        ["活动封面", "6", "豆包图像生成（seedream 5.5）", "本项目原创，可自由使用"],
        ["tabBar 图标", "8", "脚本绘制（System.Drawing）", "自制图标，无版权风险"],
        ["语音播报", "1", "豆包语音合成", "合成音色用于课程演示"],
        ["活动宣传片", "1", "豆包视频生成（seedance 2.0 fast，图生视频）", "本项目原创，可自由使用"],
    ], widths=[3.6, 2.4, 7.6, 6.6], caption="表1　素材来源总览")

    h(d, "2　图片素材明细", 1)
    body(d, "九张插画统一使用同一套风格锚点：扁平插画、低饱和蓝绿色系（主色 #2f7d6b）、圆角几何、无文字。先按 1200×675 生成 PNG，再用 sharp 转为 WebP 质量 80，总体积由 29458 KB 降至 759 KB，压缩率 97%，页面观感无明显损失。画面中均未出现真实人物、商标或校名，避免侵权与误导。")
    table(d, ["文件名", "用途", "原始体积", "优化后", "格式"], [
        ["banner-lost.webp", "首页失物招领横幅", "3.8 MB", "75.9 KB", "WebP"],
        ["banner-activity.webp", "首页校园活动横幅", "3.6 MB", "91.6 KB", "WebP"],
        ["banner-course.webp", "首页我的课表横幅", "3.4 MB", "58.3 KB", "WebP"],
        ["activity-1.webp", "网络安全讲座封面", "3.1 MB", "78.8 KB", "WebP"],
        ["activity-2.webp", "图书馆志愿整理封面", "3.2 MB", "85.7 KB", "WebP"],
        ["activity-3.webp", "校园定向越野封面", "3.3 MB", "93.4 KB", "WebP"],
        ["activity-4.webp", "AIGC 分享会封面", "3.0 MB", "71.1 KB", "WebP"],
        ["activity-5.webp", "心理健康工作坊封面", "3.2 MB", "85.1 KB", "WebP"],
        ["activity-6.webp", "旧书漂流市集封面", "3.1 MB", "119.5 KB", "WebP"],
    ], widths=[4.2, 5.4, 2.6, 2.6, 2.4], caption="表2　图片素材与压缩记录")

    h(d, "3　音频素材", 1)
    body(d, "活动详情页提供 28 秒中文女声播报，内容为网络安全讲座的时间、地点与报名提示。原始 WAV 为 44.1 kHz 双声道 16 位，体积 4877 KB；用纯 JavaScript 的 lamejs 编码为 96 kbps 单声道 MP3，体积 331 KB，压缩率 93%，手机外放清晰可辨。合成语音不含任何真人声音样本。")

    h(d, "4　视频素材", 1)
    body(d, "活动详情页内嵌一条 5 秒活动宣传短片，素材为 AIGC 图生视频：以首页「校园活动」横幅为唯一首帧，用 seedance 2.0 fast 生成 16:9、1280×720、24 fps 的 5.06 秒片段，画面内容为彩旗摆动、学生走动与镜头缓慢推进。生成工具直接输出 HEVC（H.265）封装，与作业要求的 H.264 不符，且部分浏览器与微信小程序对 HEVC 支持不稳定，因此按任务要求做了一次格式转换与压缩。")
    table(d, ["项目", "原始输出", "转换后", "说明"], [
        ["容器 / 编码", "MP4 / HEVC（hvc1）", "MP4 / H.264（avc1，Main）", "用 ffmpeg 转码，-profile:v main 保证兼容"],
        ["音频", "AAC 129 kbps", "AAC 96 kbps", "参考作业要求中音频 96 kbps 的量级"],
        ["分辨率 / 帧率", "1280×720 / 24 fps", "1280×720 / 24 fps", "保持原分辨率，避免二次损失"],
        ["时长", "5.06 秒", "5.06 秒", "不裁剪内容"],
        ["体积", "894 KB", "734 KB", "下降 18%，CRF 26 肉眼无差别"],
    ], widths=[3.4, 6.0, 6.2, 7.4], caption="表3　视频素材转换记录")
    body(d, "转换命令为 ffmpeg -i in.mp4 -c:v libx264 -crf 26 -pix_fmt yuv420p -profile:v main -c:a aac -b:a 96k -movflags +faststart out.mp4，其中 -movflags +faststart 把索引前置，H5 内联播放时可以边下边播。成品放在 uni/static/video/activity-promo.mp4，详情页用 video 组件内联展示，controls 打开、不自动播放、不使用自动循环，避免进入页面就消耗流量。原始 HEVC 文件留档在 assets-src/raw/video/activity-promo-hevc-origin.mp4，便于对照。")

    h(d, "5　图标素材", 1)
    body(d, "tabBar 的 8 个图标（首页、失物、活动、我的，各含选中与未选中两态）由脚本按 81×81 像素绘制，线条与配色与主色一致，未使用图标库字体或第三方素材包，因此不涉及署名要求。")

    h(d, "6　开源依赖与许可", 1)
    table(d, ["依赖", "版本", "许可证", "用途"], [
        ["express", "4.x", "MIT", "后端 Web 框架"],
        ["jsonwebtoken", "9.x", "MIT", "JWT 签发与校验"],
        ["bcryptjs", "2.x", "MIT", "密码哈希"],
        ["vue", "3.4", "MIT", "前端框架"],
        ["element-plus", "2.x", "MIT", "管理端组件库"],
        ["pinia / pinia-plugin-persistedstate", "2.x / 3.2", "MIT", "状态管理与持久化"],
        ["crypto-js", "4.x", "MIT", "token 本地加密"],
        ["sharp", "0.33", "Apache-2.0", "图片压缩"],
        ["@breezystack/lamejs", "1.2.7", "LGPL-3.0", "WAV 转 MP3"],
    ], widths=[6.2, 3.4, 3.4, 6.2], caption="表4　开源依赖与许可证")
    body(d, "以上依赖均为宽松许可，MIT 与 Apache-2.0 允许商用与修改；lamejs 为 LGPL-3.0，本项目以独立依赖方式引用、未修改其源码，符合许可要求。答辩材料中已保留依赖清单，便于核对开源引用声明。")

    h(d, "7　授权凭证与留存位置", 1)
    body(d, "下表逐项列出每类素材的授权依据、凭证形式与在工程内的存放位置，答辩时可照表当场调出核对。AIGC 素材的提示词与原始生成文件与工程同库存放，可在评委面前复现生成过程；自制素材保留可执行脚本，任何人重跑脚本都能得到同样结果。")
    table(d, ["素材类别", "授权依据与凭证形式", "凭证留存位置"], [
        ["首页横幅（3 张）", "AIGC 生成提示词原文、原始 PNG、页面「图由 AI 生成」角标", "docs\\prompts.md；assets-src\\raw\\banner-*.png"],
        ["活动封面（6 张）", "AIGC 生成提示词原文、原始 PNG、封面下方 AIGC 标识", "docs\\prompts.md；assets-src\\raw\\activity-1~6.png"],
        ["语音播报（1 条）", "合成原始 WAV、转码参数与体积报告", "assets-src\\raw\\activity-intro.wav；assets-src\\audio-optimize-report.json"],
        ["活动宣传片（1 条）", "图生视频提示词原文、首帧原图、HEVC 原始输出、H.264 成品", "docs\\prompts.md；assets-src\\raw\\video\\activity-promo-hevc-origin.mp4；uni\\static\\video\\activity-promo.mp4"],
        ["tabBar 图标（8 个）", "绘制脚本（可一键复现）+ 图标预览截图", "assets-src\\make-tabbar-icons.ps1；docs\\screenshots\\auth-tabbar-icons.png"],
        ["开源依赖", "各依赖 LICENSE 文件与版本锁文件", "server\\package-lock.json；admin\\package-lock.json；node_modules\\<包名>\\LICENSE"],
        ["页面截图", "功能实拍截图（图 1–图 12）", "docs\\screenshots\\"],
    ], widths=[3.6, 6.8, 8.6], caption="表5　授权凭证与凭证截图位置")
    pic(d, "auth-tabbar-icons.png", "图1　tabBar 八个图标凭证截图（左起：首页、首页选中、失物、失物选中、活动、活动选中、我的、我的选中），均由 make-tabbar-icons.ps1 生成", 13.4)

    h(d, "8　AIGC 生成声明", 1)
    body(d, "图片、语音与短片由 AIGC 生成，页面中已在横幅角落与活动封面下方标注「图由 AI 生成」提示，视频卡片下方注明「AIGC 生成 · 5 秒 · H.264/MP4」，符合课程对 AIGC 素材可见标识的要求。生成时使用的提示词、参数与人工调整记录见《AI 使用声明》附表。")
    save(d, "素材来源与授权清单.docx")


# ============================ 文档五：AI 使用声明 ============================
def doc_ai():
    d = init_doc()
    title(d, "校园服务小程序 · AI 使用声明", "声明 AIGC 工具的使用范围、生成内容与人工核对过程")

    h(d, "1　声明事项", 1)
    body(d, "本作业在开发过程中使用了豆包（对话、图像生成、语音合成）与通义灵码（代码补全与问答）两类 AIGC 工具。以下逐项说明使用环节、生成内容、人工修改方式，并承诺所有提交的代码、文档与素材均已由本人核对，不存在直接抄袭他人成果或伪造测试数据的情况。")

    h(d, "2　使用范围", 1)
    table(d, ["阶段", "使用的工具", "AI 承担的工作", "本人完成的工作"], [
        ["需求与设计", "豆包", "梳理功能清单、给出数据表与接口草案", "确定选题范围，删减超出课程要求的功能，改写为校园场景口径"],
        ["后端开发", "通义灵码", "生成 controller 与中间件骨架、参数校验片段", "调整表结构，补充权限判断与脱敏逻辑，逐行核对 SQL"],
        ["PC 管理端", "通义灵码 + 豆包", "生成表格页与表单页骨架、Element Plus 用法示例", "统一视觉变量，改写交互细节，处理持久化与路由守卫"],
        ["移动端", "豆包", "生成 uni-app 页面骨架与 request 封装思路", "按 rpx 重排布局，替换为自有接口，处理条件编译"],
        ["素材制作", "豆包图像、语音与视频", "生成 3 张横幅、6 张封面、1 段播报语音与 1 条 5 秒宣传片", "确定风格锚点，筛选可用图，压缩图片、转码视频并标注 AI 标识"],
        ["测试与文档", "豆包 + 通义灵码", "生成测试用例清单与报告框架", "实际执行测试、记录真实结果、修正误判用例"],
    ], widths=[3.0, 3.6, 6.4, 6.2], caption="表1　AIGC 使用范围")

    h(d, "3　生成内容的核对方式", 1)
    body(d, "代码类产出遵循三条规则：一是所有 AI 生成的接口都要用 curl 或 Node fetch 实际调用一次，确认状态码与字段符合预期；二是权限相关代码必须人工复核，明确「谁能改谁的数据」；三是 AI 给出的库版本与工程实际不一致时以实际依赖为准，例如把 pinia-plugin-persistedstate 从 4.x 降到 3.2.3 以兼容 Pinia 2。")
    body(d, "文档类产出不直接采用 AI 的结论性描述，测试报告中的每一条数据都来自本地实跑记录，例如限流在第 47 次触发、图片压缩率 97%、接口平均响应 12 ms，均可复现。")
    body(d, "素材类产出经过风格一致性筛选：首轮生成的图片若出现真实商标、文字或人物肖像即弃用，最终保留的九张均为低饱和扁平插画，并在页面中标注 AI 生成。")

    h(d, "4　原创性与合规承诺", 1)
    body(d, "本作业的选题、功能取舍、数据表设计、页面视觉与测试执行均由本人完成，AIGC 仅作为辅助工具参与初稿生成。工程中未使用来源不明的第三方代码片段与图片，开源依赖的许可证见《素材来源与授权清单》。如评审需要，可提供完整的对话记录与提示词清单以供核查。")

    h(d, "5　提示词记录（摘录）", 1)
    table(d, ["序号", "用途", "提示词要点", "采纳情况"], [
        ["P01", "首页横幅", "扁平插画，学生在失物招领桌前寻找物品，低饱和蓝绿主色 #2f7d6b，圆角几何，无文字", "采用，压缩为 WebP"],
        ["P02", "活动封面", "校园广场摊位、彩旗、人群剪影，与横幅同一风格锚点，16:9", "采用，用于活动列表"],
        ["P03", "语音播报", "中文女声，语速中等，播报网络安全讲座时间地点与报名方式，约 30 秒", "采用，转 96 kbps MP3"],
        ["P04", "后端骨架", "Express 路由 + controller 分层，统一响应 {code,message,data}，参数化查询", "采用后改写，补充权限与脱敏"],
        ["P05", "管理端表格页", "Vue3 + Element Plus 表格页，含筛选表单、分页、操作列", "采用后调整列宽与按钮文案"],
        ["P06", "测试用例", "为失物与活动模块列出功能与安全测试用例，含预期结果", "采用后按实际执行结果修正"],
        ["P07", "活动宣传片", "以校园活动横幅为首帧，彩旗摆动、学生走动、镜头缓慢推进，扁平插画风、低饱和蓝绿、无文字无字幕，5 秒 16:9", "采用，HEVC 原始输出转 H.264 后内联到详情页"],
    ], widths=[1.6, 3.2, 9.6, 4.8], caption="表2　提示词与采纳情况")
    body(d, "完整的提示词文件随工程提交，位于 docs/prompts.md；通义灵码的逐次使用记录见《通义灵码使用记录表》。")
    save(d, "AI使用声明.docx")


# ============================ 文档六：通义灵码使用记录表 ============================
def doc_lingma():
    d = init_doc()
    title(d, "通义灵码使用记录表", "课程：网页前端技术　工具：通义灵码（VS Code 扩展 2.6.11）")
    table(d, ["序号", "日期", "提问或补全内容", "生成结果摘要", "采纳与修改", "对应文件"], [
        ["1", "12-10", "写一个 Express 统一响应工具，含成功与失败两种", "给出 ok/fail 两个函数与 AppError 类", "采纳，补充 code 默认值 200 与 message 兜底", "server/src/utils/response.js"],
        ["2", "12-10", "JWT 登录中间件怎么写，要区分学生与管理员", "signToken、authRequired、adminOnly 三段", "采纳，加入 token 过期提示与 role 校验顺序调整", "server/src/middleware/auth.js"],
        ["3", "12-10", "失物列表要支持关键字、类型、状态筛选和分页", "拼接 where 数组 + 参数数组的写法", "采纳，补 limit 上限 100 与排序", "server/src/controllers/lostController.js"],
        ["4", "12-11", "手机号脱敏函数，中间四位打星", "正则替换实现", "采纳，补充空值与长度不足的兜底", "server/src/utils/security.js"],
        ["5", "12-11", "Element Plus 表格页模板，含筛选表单与分页", "完整单文件组件骨架", "采纳，改列宽、换成本项目字段", "admin/src/views/lost/LostList.vue"],
        ["6", "12-11", "Pinia 持久化存 token 并加密", "persist + crypto-js AES 的写法", "采纳，密钥改到 secret.js 统一管理", "admin/src/store/user.js"],
        ["7", "12-11", "Vue Router 守卫：未登录跳登录页，非管理员退出", "beforeEach 判断 token 与 role", "采纳，补充 redirect 参数", "admin/src/router/index.js"],
        ["8", "12-11", "uni.request 封装，带 loading 计数与 401 处理", "Promise 封装 + 拦截器写法", "采纳，改条件编译 baseURL", "uni/utils/request.js"],
        ["9", "12-11", "限流中间件：每分钟 60 次", "Map 记录 IP 与时间窗口", "采纳，补充定期清理过期记录", "server/src/middleware/rateLimit.js"],
        ["10", "12-12", "为失物与活动模块设计测试用例", "给出功能与安全用例清单", "采纳，执行后按真实结果修正两条", "server/tests/security-test.mjs"],
    ], widths=[1.2, 1.8, 6.0, 4.6, 5.0, 5.2])
    body(d, "说明：以上记录为实际使用过程摘录，生成代码均经人工核对与修改后合入工程；表中文件路径对应最终提交的源码目录。")
    save(d, "通义灵码使用记录表.docx")


if __name__ == "__main__":
    doc_requirements()
    doc_api()
    doc_test()
    doc_assets()
    doc_ai()
    doc_lingma()