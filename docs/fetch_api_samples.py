# -*- coding: utf-8 -*-
"""抓取真实接口请求/响应样本，供《接口文档》使用。"""
import json
import os
import subprocess

BASE = "http://localhost:3000/api"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "_api_samples")
os.makedirs(OUT, exist_ok=True)


def curl(method, path, body=None, token=None):
    cmd = ["curl.exe", "-s", "-X", method, BASE + path]
    if body is not None:
        cmd += ["-H", "Content-Type: application/json", "-d", json.dumps(body, ensure_ascii=False)]
    if token:
        cmd += ["-H", "Authorization: Bearer " + token]
    out = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8")
    return out.stdout.strip()


samples = {}

# 1 登录（学生）
raw = curl("POST", "/auth/login", {"student_no": "20240101", "password": "123456"})
samples["login"] = raw
token = json.loads(raw)["data"]["token"]

# 2 登录（管理员）
raw = curl("POST", "/auth/login", {"student_no": "admin", "password": "123456"})
samples["login_admin"] = raw
admin_token = json.loads(raw)["data"]["token"]

# 3 密码错误
samples["login_fail"] = curl("POST", "/auth/login", {"student_no": "20240101", "password": "000000"})

# 4 当前用户
samples["me"] = curl("GET", "/auth/me", token=token)

# 5 失物列表（筛选 + 分页）
samples["lost_list"] = curl("GET", "/lost-items?page=1&limit=3&type=lost&keyword=%E5%8D%A1")

# 6 失物详情
samples["lost_detail"] = curl("GET", "/lost-items/1")

# 7 失物不存在
samples["lost_404"] = curl("GET", "/lost-items/99999")

# 8 活动列表
samples["act_list"] = curl("GET", "/activities?page=1&limit=2")

# 9 活动报名
samples["signup"] = curl("POST", "/activities/3/signup", token=token)

# 10 重复报名
samples["signup_dup"] = curl("POST", "/activities/3/signup", token=token)

# 11 我的报名
samples["act_mine"] = curl("GET", "/activities/mine", token=token)

# 12 课表
samples["courses"] = curl("GET", "/courses?class_name=%E6%95%B0%E5%AD%97%E5%AA%92%E4%BD%93%E6%8A%80%E6%9C%AF2401")

# 13 班级列表
samples["classes"] = curl("GET", "/courses/classes")

# 14 数据概览（管理员）
samples["overview"] = curl("GET", "/stats/overview", token=admin_token)

# 15 越权访问（学生访问管理接口）
samples["forbidden"] = curl("GET", "/stats/overview", token=token)

# 16 移动端首页聚合
samples["mobile_home"] = curl("GET", "/mobile/home")

# 17 通知
samples["notices"] = curl("GET", "/notices")

# 18 用户列表（管理员）
samples["users"] = curl("GET", "/users?page=1&limit=3", token=admin_token)

with open(os.path.join(OUT, "samples.json"), "w", encoding="utf-8") as fp:
    json.dump(samples, fp, ensure_ascii=False, indent=1)

for k, v in samples.items():
    print(k, len(v), v[:90].replace("\n", " "))
