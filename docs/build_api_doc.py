# -*- coding: utf-8 -*-
"""用真实抓取的响应样本生成《接口文档.md》"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, "_api_samples", "samples.json"), encoding="utf-8"))


def pretty(raw, trim_list=True):
    try:
        obj = json.loads(raw)
    except Exception:
        return raw
    if trim_list and isinstance(obj.get("data"), list) and len(obj["data"]) > 1:
        obj = dict(obj)
        obj["data"] = [obj["data"][0]]
        if "total" in obj:
            obj["_note"] = "示例只保留首条，实际返回 total 条"
    txt = json.dumps(obj, ensure_ascii=False, indent=2)
    # 截断超长 token
    if '"token"' in txt:
        import re
        txt = re.sub(r'("token": ")([^"]{24})[^"]*(")', r'\1\2…（省略，实际为完整 JWT）\3', txt)
    return txt


def block(title, method, path, req=None, resp_key="", note=""):
    lines = [f"#### {title}", "", "```http", f"{method} {path}", "```", ""]
    if req:
        lines += ["请求体：", "", "```json", json.dumps(req, ensure_ascii=False, indent=2), "```", ""]
    if note:
        lines += [note, ""]
    lines += ["响应：", "", "```json", pretty(S[resp_key]), "```", ""]
    return "\n".join(lines)


ROWS = [
    ("POST", "/api/auth/login", "学号登录，返回 JWT", "公开（严格限流）"),
    ("POST", "/api/auth/register", "注册学生账号", "公开（严格限流）"),
    ("GET", "/api/auth/me", "获取当前登录用户", "需登录"),
    ("PUT", "/api/auth/password", "修改密码", "需登录"),
    ("GET", "/api/lost-items", "失物列表，支持 type/category/status/keyword/page/limit", "可选登录"),
    ("GET", "/api/lost-items/mine", "我发布的失物", "需登录"),
    ("GET", "/api/lost-items/:id", "失物详情（浏览量 +1）", "可选登录"),
    ("POST", "/api/lost-items", "发布失物/招领", "需登录"),
    ("PUT", "/api/lost-items/:id", "编辑本人发布的信息", "需登录"),
    ("PATCH", "/api/lost-items/:id/status", "标记已认领 / 重新开放", "本人或管理员"),
    ("DELETE", "/api/lost-items/:id", "删除信息", "本人或管理员"),
    ("GET", "/api/activities", "活动列表，支持 status/category/keyword", "可选登录"),
    ("GET", "/api/activities/mine", "我的报名", "需登录"),
    ("GET", "/api/activities/:id", "活动详情", "可选登录"),
    ("GET", "/api/activities/:id/signups", "报名名单", "仅管理员"),
    ("POST", "/api/activities", "新建活动", "仅管理员"),
    ("PUT", "/api/activities/:id", "编辑活动", "仅管理员"),
    ("DELETE", "/api/activities/:id", "删除活动", "仅管理员"),
    ("POST", "/api/activities/:id/signup", "报名（名额与截止时间二次校验）", "需登录"),
    ("DELETE", "/api/activities/:id/signup", "取消报名（软取消）", "需登录"),
    ("GET", "/api/courses", "按班级查课表", "公开"),
    ("GET", "/api/courses/classes", "班级列表", "公开"),
    ("POST", "/api/courses", "新增课程", "仅管理员"),
    ("PUT", "/api/courses/:id", "编辑课程", "仅管理员"),
    ("DELETE", "/api/courses/:id", "删除课程", "仅管理员"),
    ("GET", "/api/users", "用户列表", "仅管理员"),
    ("PATCH", "/api/users/:id/status", "启用/停用账号", "仅管理员"),
    ("GET", "/api/stats/overview", "数据概览", "仅管理员"),
    ("GET", "/api/notices", "通知列表", "公开"),
    ("POST", "/api/notices", "发布通知", "仅管理员"),
    ("GET", "/api/mobile/home", "移动端首页聚合（横幅+通知+最新失物+活动）", "公开"),
    ("GET", "/api/mobile/lost-items", "移动端失物列表", "可选登录"),
    ("GET", "/api/mobile/lost-items/:id", "移动端失物详情", "可选登录"),
    ("GET", "/api/mobile/activities", "移动端活动列表", "可选登录"),
    ("GET", "/api/mobile/activities/:id", "移动端活动详情", "可选登录"),
]

head = """# 校园服务小程序 · 接口文档

- 基础地址：`http://localhost:3000/api`
- 协议：HTTP/1.1，请求与响应均为 UTF-8 的 JSON
- 鉴权：除标注“公开”的接口外，均需在请求头携带 `Authorization: Bearer <token>`，token 由登录接口签发，有效期 7 天
- 限流：全局 60 次/分钟；登录与注册 10 次/分钟；写操作 20 次/分钟
- 分页：列表接口统一支持 `page`（默认 1）与 `limit`（默认 10，服务端夹在 1–100 之间），响应附 `total`

## 统一响应结构

```json
{ "code": 200, "message": "success", "data": {} }
```

| code | 含义 | 典型场景 |
|---|---|---|
| 200 | 成功 | 正常返回 |
| 400 | 参数错误 | 必填项缺失、格式不合法 |
| 401 | 未登录或 token 失效 | 未携带 token、token 过期 |
| 403 | 无权限 | 学生访问管理员接口 |
| 404 | 资源不存在 | 查询已删除的失物 |
| 409 | 状态冲突 | 重复报名、名额已满 |
| 429 | 触发限流 | 短时间内高频请求 |
| 500 | 服务端异常 | 未预期错误（不返回堆栈） |

## 接口清单（共 35 个）

| 方法 | 路径 | 说明 | 鉴权 |
|---|---|---|---|
"""

body_rows = "\n".join(f"| {m} | `{p}` | {d} | {a} |" for m, p, d, a in ROWS)

examples = ["## 真实请求与响应示例", "",
            "以下示例均由 `curl` 直接调用本地服务取得，未做人工改写（列表类只保留首条以免篇幅过长，登录类 token 做了省略处理）。", ""]

examples.append("### 一、认证")
examples.append(block("1.1 学号登录", "POST", "/api/auth/login",
                      {"student_no": "20240101", "password": "123456"}, "login"))
examples.append(block("1.2 管理员登录", "POST", "/api/auth/login",
                      {"student_no": "admin", "password": "123456"}, "login_admin"))
examples.append(block("1.3 密码错误", "POST", "/api/auth/login",
                      {"student_no": "20240101", "password": "000000"}, "login_fail"))
examples.append(block("1.4 获取当前用户", "GET", "/api/auth/me", None, "me",
                      "请求头：`Authorization: Bearer <token>`"))
examples.append("### 二、失物招领")
examples.append(block("2.1 失物列表（关键字 + 类型筛选，每页 3 条）", "GET",
                      "/api/lost-items?page=1&limit=3&type=lost&keyword=卡", None, "lost_list"))
examples.append(block("2.2 失物详情", "GET", "/api/lost-items/1", None, "lost_detail"))
examples.append(block("2.3 查询不存在的记录", "GET", "/api/lost-items/99999", None, "lost_404"))
examples.append("### 三、活动报名")
examples.append(block("3.1 活动列表", "GET", "/api/activities?page=1&limit=2", None, "act_list"))
examples.append(block("3.2 报名活动", "POST", "/api/activities/3/signup", None, "signup",
                      "无需请求体，用户由 token 识别；`data.signed` 为报名成功后的人数"))
examples.append(block("3.3 重复报名被拒", "POST", "/api/activities/3/signup", None, "signup_dup"))
examples.append(block("3.4 我的报名", "GET", "/api/activities/mine", None, "act_mine"))
examples.append("### 四、课表")
examples.append(block("4.1 按班级查课表", "GET", "/api/courses?class_name=数字媒体技术2401", None, "courses"))
examples.append(block("4.2 班级列表", "GET", "/api/courses/classes", None, "classes"))
examples.append("### 五、用户与统计")
examples.append(block("5.1 数据概览", "GET", "/api/stats/overview", None, "overview",
                      "请求头使用管理员 token"))
examples.append(block("5.2 学生访问管理员接口", "GET", "/api/stats/overview", None, "forbidden",
                      "请求头使用学生 token，被 adminOnly 中间件拦截"))
examples.append(block("5.3 用户列表", "GET", "/api/users?page=1&limit=3", None, "users"))
examples.append("### 六、通知与移动端聚合")
examples.append(block("6.1 通知列表", "GET", "/api/notices", None, "notices"))
examples.append(block("6.2 移动端首页聚合", "GET", "/api/mobile/home", None, "mobile_home",
                      "一次返回横幅、通知、最新失物与进行中活动，减少弱网下的请求次数"))

tail = """
## 数据与字段约定

- 时间统一为 `YYYY-MM-DD HH:mm:ss` 字符串，服务端按本地时区生成
- 失物 `type`：`lost` 丢失 / `found` 捡到；`status`：`open` 待认领 / `closed` 已认领
- 活动 `status`：`open` 报名中 / `full` 已满 / `closed` 已结束
- 报名记录 `status`：`signed` 已报名 / `canceled` 已取消，取消为软删除，保留统计口径
- 手机号在列表与详情中对非本人一律脱敏为 `138****8888`
- 所有查询使用参数化占位符，接口响应不含 `password_hash` 与 SQL 语句
"""

md = head + body_rows + "\n\n" + "\n".join(examples) + tail
out = os.path.join(os.path.dirname(HERE), "docs", "接口文档.md")
with open(out, "w", encoding="utf-8") as fp:
    fp.write(md)
print("已生成:", out, len(md), "字符")