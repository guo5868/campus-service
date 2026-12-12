<template>
  <div class="login-page">
    <div class="login-card">
      <div class="brand">
        <div class="logo">校</div>
        <div>
          <h1>校园服务小程序</h1>
          <p class="muted">管理后台 · 失物招领 / 活动报名 / 课表查询</p>
        </div>
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent>
        <el-form-item label="账号" prop="student_no">
          <el-input v-model="form.student_no" placeholder="管理员账号 admin" size="large" clearable>
            <template #prefix><el-icon><User /></el-icon></template>
          </el-input>
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="演示密码 123456"
            size="large"
            show-password
            @keyup.enter="handleLogin"
          >
            <template #prefix><el-icon><Lock /></el-icon></template>
          </el-input>
        </el-form-item>
        <el-button type="primary" size="large" class="submit" :loading="loading" @click="handleLogin">
          登录
        </el-button>
      </el-form>

      <p class="tip muted">
        演示账号：<strong>admin / 123456</strong>（管理员）<br />
        学生账号登录管理端会被拒绝，请使用移动端
      </p>
    </div>
    <p class="footer muted">网页前端技术 · 综合大作业　|　素材由 AIGC 生成，仅用于课程学习</p>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/store/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const formRef = ref()
const loading = ref(false)
const form = reactive({ student_no: 'admin', password: '123456' })

const rules = {
  student_no: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' }
  ]
}

async function handleLogin() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    const user = await userStore.login({ ...form })
    if (user.role !== 'admin') {
      userStore.logout()
      ElMessage.error('该账号不是管理员，无法登录管理端')
      return
    }
    ElMessage.success(`欢迎回来，${user.name}`)
    router.replace(route.query.redirect || '/dashboard')
  } catch (e) {
    // 错误提示已在 request 拦截器统一处理
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background:
    radial-gradient(circle at 15% 20%, rgba(47, 125, 107, 0.12), transparent 45%),
    radial-gradient(circle at 85% 75%, rgba(47, 125, 107, 0.1), transparent 40%),
    var(--c-bg);
  gap: 18px;
}

.login-card {
  width: 400px;
  background: #fff;
  border-radius: 16px;
  padding: 32px;
  box-shadow: 0 12px 40px rgba(31, 45, 61, 0.1);
}

.brand {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 24px;
}

.logo {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--c-primary);
  color: #fff;
  font-weight: 700;
  font-size: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.brand h1 {
  margin: 0;
  font-size: 18px;
}

.brand p {
  margin: 2px 0 0;
}

.submit {
  width: 100%;
  margin-top: 4px;
  background: var(--c-primary);
  border-color: var(--c-primary);
}

.tip {
  margin: 18px 0 0;
  line-height: 1.7;
}

.footer {
  font-size: 12px;
}
</style>