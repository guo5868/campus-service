# -*- coding: utf-8 -*-
"""生成三张页面原型草图（线框图），供《需求与设计说明书》使用。"""
import os
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "screenshots")
os.makedirs(OUT, exist_ok=True)

FONT = "C:/Windows/Fonts/msyh.ttc"
FONTB = "C:/Windows/Fonts/msyhbd.ttc"

BG = (255, 255, 255)
LINE = (176, 182, 190)
FILL = (244, 246, 248)
FILL2 = (232, 236, 240)
TEXT = (60, 66, 74)
ACCENT = (46, 125, 98)


def f(size, bold=False):
    return ImageFont.truetype(FONTB if bold else FONT, size)


def box(d, xy, label="", fill=FILL, outline=LINE, radius=6, size=14, dash=False, center=True, color=TEXT):
    x1, y1, x2, y2 = xy
    d.rounded_rectangle(xy, radius=radius, fill=fill, outline=outline, width=2)
    if label:
        font = f(size)
        bb = d.textbbox((0, 0), label, font=font)
        tw, th = bb[2] - bb[0], bb[3] - bb[1]
        tx = x1 + (x2 - x1 - tw) / 2 if center else x1 + 12
        ty = y1 + (y2 - y1 - th) / 2 - 3
        d.text((tx, ty), label, font=font, fill=color)


def tx(d, xy, s, size=15, bold=False, color=TEXT):
    d.text(xy, s, font=f(size, bold), fill=color)


def dotline(d, x1, y1, x2, y2):
    step = 8
    n = int(max(abs(x2 - x1), abs(y2 - y1)) / step)
    for i in range(n):
        t0 = i / n
        t1 = (i + 0.5) / n
        d.line([(x1 + (x2 - x1) * t0, y1 + (y2 - y1) * t0),
                (x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1)], fill=LINE, width=2)


# ---------------- 图 1：PC 管理端登录 ----------------
def pc_login():
    W, H = 1200, 760
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    d.rectangle([(0, 0), (W, 60)], fill=FILL2)
    tx(d, (24, 18), "校园服务管理端　/　登录", 16, True)
    box(d, (330, 130, 870, 640), "", fill=(252, 252, 253))
    tx(d, (390, 180), "校园服务小程序", 26, True, ACCENT)
    tx(d, (390, 220), "管理员登录", 15)
    box(d, (390, 275, 810, 330), "请输入账号（admin）", fill=BG, size=15, center=False)
    box(d, (390, 355, 810, 410), "请输入密码（••••••）", fill=BG, size=15, center=False)
    box(d, (390, 445, 810, 500), "登　录", fill=ACCENT, outline=ACCENT, color=(255, 255, 255), size=17)
    tx(d, (390, 525), "演示账号：admin / 123456", 13, color=(120, 126, 134))
    tx(d, (330, 675), "说明：登录成功后签发 JWT，前端加密存入 Pinia 持久化存储", 13, color=(120, 126, 134))
    img.save(os.path.join(OUT, "w1-pc-login.png"))


# ---------------- 图 2：PC 管理端失物列表 ----------------
def pc_list():
    W, H = 1200, 760
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    # 侧边栏
    d.rectangle([(0, 0), (200, H)], fill=(38, 44, 52))
    tx(d, (22, 24), "校园服务", 17, True, (255, 255, 255))
    menu = ["数据概览", "失物管理", "活动管理", "课表管理", "用户管理"]
    for i, m in enumerate(menu):
        y = 90 + i * 46
        if i == 1:
            d.rounded_rectangle([(12, y - 8), (188, y + 26)], radius=6, fill=(46, 125, 98))
        tx(d, (26, y), m, 15, False, (232, 236, 240))
    # 顶栏
    d.rectangle([(200, 0), (W, 56)], fill=FILL2)
    tx(d, (222, 16), "首页 / 失物管理", 15)
    tx(d, (1050, 16), "李老师 v", 15)
    # 筛选条
    box(d, (222, 78, 380, 118), "关键字搜索", size=14, center=False)
    box(d, (392, 78, 500, 118), "类型：全部 v", size=14)
    box(d, (512, 78, 640, 118), "分类：全部 v", size=14)
    box(d, (652, 78, 760, 118), "状态：全部 v", size=14)
    box(d, (1160, 78, 1160, 118), "", fill=BG, outline=BG)
    box(d, (1000, 78, 1176, 118), "＋ 新增失物", fill=ACCENT, outline=ACCENT, color=(255, 255, 255), size=15)
    # 表格
    d.rounded_rectangle([(222, 140), (1176, 700)], radius=8, outline=LINE, width=2, fill=BG)
    cols = [(222, 300, "标题"), (300, 420, "类型"), (420, 520, "分类"),
            (520, 700, "地点"), (700, 830, "联系方式"), (830, 980, "状态"), (980, 1176, "操作")]
    d.rectangle([(222, 140), (1176, 186)], fill=FILL2)
    for x1, x2, name in cols:
        tx(d, (x1 + 14, 154), name, 14, True)
    for i in range(6):
        y = 186 + i * 80
        d.line([(222, y + 80), (1176, y + 80)], fill=(228, 232, 236), width=1)
        dotline(d, cols[0][0] + 14, y + 36, cols[0][1] - 14, y + 36)
        for k in range(1, 6):
            box(d, (cols[k][0] + 14, y + 22, cols[k][1] - 16, y + 50), "", fill=(248, 249, 250), outline=(226, 230, 234))
        box(d, (cols[6][0] + 14, y + 22, cols[6][1] - 16, y + 50), "查看 / 认领 / 删除", size=12, fill=BG, outline=LINE)
    tx(d, (222, 716), "共 12 条　　‹ 1 2 ›　　每页 10 条", 13, color=(120, 126, 134))
    img.save(os.path.join(OUT, "w2-pc-list.png"))


# ---------------- 图 3：移动端首页 ----------------
def mp_home():
    W, H = 420, 860
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([(8, 8), (W - 8, H - 8)], radius=28, outline=LINE, width=2)
    # 状态栏
    tx(d, (40, 30), "9:41", 12, True)
    tx(d, (W - 90, 30), "信号  100%", 11)
    # 头部
    d.rectangle([(9, 60), (W - 9, 230)], fill=ACCENT)
    tx(d, (34, 92), "你好，同学", 22, True, (255, 255, 255))
    tx(d, (34, 126), "今天校园里有什么新鲜事？", 12, False, (232, 240, 236))
    box(d, (34, 156, W - 34, 204), "搜索失物信息", fill=BG, outline=BG, size=13, center=False)
    # 横幅
    box(d, (34, 246, W - 34, 386), "AIGC 横幅（活动 / 失物 / 课表轮播）", fill=(250, 240, 232), outline=(226, 200, 176), size=13)
    # 宫格
    for i, name in enumerate(["失物招领", "发布信息", "活动报名", "我的课表"]):
        x = 34 + i * 88
        box(d, (x, 406, x + 72, 470), "图标", fill=(252, 246, 246), outline=(236, 214, 214), size=11)
        tx(d, (x + 6, 478), name, 12)
    # 数据条
    d.rounded_rectangle([(34, 514), (W - 34, 588)], radius=10, fill=BG, outline=LINE, width=2)
    for i, (num, lab) in enumerate([("10", "待认领"), ("5", "可报名"), ("0", "已报名")]):
        cx = 34 + 60 + i * 120
        tx(d, (cx - 12, 526), num, 18, True, ACCENT)
        tx(d, (cx - 22, 556), lab, 11)
    # 通知列表
    tx(d, (34, 610), "校园通知", 15, True)
    tx(d, (W - 90, 612), "3 条", 11, color=(140, 146, 154))
    for i in range(3):
        y = 640 + i * 60
        d.rounded_rectangle([(34, y), (W - 34, y + 50)], radius=8, fill=(250, 251, 252), outline=(230, 234, 238), width=1)
        tx(d, (48, y + 8), "● 通知标题", 12)
        tx(d, (48, y + 28), "12-11 13:24", 10, color=(150, 156, 164))
    # tabbar
    d.rectangle([(9, H - 78), (W - 9, H - 9)], fill=(252, 252, 253))
    d.line([(9, H - 78), (W - 9, H - 78)], fill=(228, 232, 236), width=2)
    for i, name in enumerate(["首页", "失物招领", "活动", "我的"]):
        x = 30 + i * 96
        tx(d, (x + 8, H - 62), "○", 16, color=ACCENT if i == 0 else (160, 166, 174))
        tx(d, (x, H - 34), name, 11)
    img.save(os.path.join(OUT, "w3-mp-home.png"))


if __name__ == "__main__":
    pc_login()
    pc_list()
    mp_home()
    for n in ["w1-pc-login.png", "w2-pc-list.png", "w3-mp-home.png"]:
        p = os.path.join(OUT, n)
        print("已生成:", p, os.path.getsize(p), "bytes")
